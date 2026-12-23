import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import client from '../api/common/client.js';
import { salesInvoicesApi } from '../api/account/salesInvoices.js';
import { creditNotesApi } from '../api/account/creditNotes.js';
import { receiptVouchersApi } from '../api/account/receiptVouchers.js';
import { stockAdjustmentsApi } from '../api/inventory/stockAdjustments.js';
import { runMutation, inventoryUpdate } from './mutation.js';
import { watchReceiptPosts } from './receiptPosting.js';
import { adjustmentDraft } from '../features/inventory/adjustment.js';
import { invoiceAmounts, persistedInvoice, saleSession, draftKey, receiptFor } from '../features/sales/invoiceSale.js';
import { businessDate, selectBusinessZone } from '../utils/businessDate.js';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const id = '12345678-abcd-4321-abcd-123456789abc';
const fixtures = {
  products: { sku: 'ABC', productName: 'Tea' },
  productCategories: { name: 'Drinks' },
  productBatches: { batchNumber: 'BX' },
  productPrices: { price: 12.5 },
  productSerials: { serialNumber: 'S1' },
  productUoms: { conversionFactor: 5 },
  unitOfMeasures: { name: 'Pack' },
  inventoryPeriods: { startDate: '2026-01-01' },
  inventorySnapshots: { snapshotDate: '2026-01-01' },
  inventoryValuations: { stockMovementId: 'M1' },
  warehouseLocations: { locationName: 'Shelf' },
  warehouses: { warehouseName: 'Shop' }
};

for (const [name, data] of Object.entries(fixtures)) {
  test('F01 full ID and fields for ' + name, async t => {
    const module = await import('../api/inventory/' + name + '.js');
    const update = inventoryUpdate(module[name + 'Api'].update);
    const path = name.replace(/[A-Z]/g, char => '-' + char.toLowerCase());
    const put = t.mock.method(client, 'put', async () => ({ data: {} }));
    await runMutation(update, { id, data });
    assert.equal(put.mock.callCount(), 1);
    const [url, body] = JSON.parse(JSON.stringify(put.mock.calls[0].arguments));
    assert.equal(url, '/api/inventory/' + path + '/' + id);
    for (const [field, value] of Object.entries(data)) assert.equal(body.data[field], value);
    await assert.rejects(runMutation(update, [id, data]), TypeError);
    assert.equal(put.mock.callCount(), 1);
  });
}

test('F05 live stock only opens a prefilled adjustment draft', async t => {
  const stock = { productId: id, warehouseId: 'w', locationId: 'l', batchId: 'b', serialId: 's', quantity: 40 };
  const draft = adjustmentDraft(stock, '2026-04-01');
  assert.equal(draft.quantity, '');
  assert.equal(draft.status, 'DRAFT');
  for (const key of ['warehouseId', 'locationId', 'productId', 'serialId', 'batchId']) assert.equal(draft[key], stock[key]);
  const post = t.mock.method(client, 'post', async () => ({ data: { data: { id, status: 'DRAFT' } } }));
  const saved = await stockAdjustmentsApi.create({ ...draft, lines: [{ ...draft, quantity: 2 }] });
  assert.equal(saved.status, 'DRAFT');
  const [url, body] = JSON.parse(JSON.stringify(post.mock.calls[0].arguments));
  assert.equal(url, '/api/inventory/stock-adjustments');
  assert.equal(body.data.lines[0].productId, id);
  assert.equal(body.data.lines[0].quantity, 2);
  assert.doesNotMatch(source('api/inventory/inventoryStocks.js'), /apiClient\.(put|post|delete)/);
  for (const name of ['inventoryCostLayers','openingStocks','stockAdjustments','stockMovements','stockMovementLines','stockReservations','stockTransfers']) {
    assert.doesNotMatch(source('api/inventory/' + name + '.js'), /apiClient\.put\(/);
  }
});

test('F04 mutateAsync awaits hook and per-call callbacks for post, cancel and receipt', async () => {
  const code = source('hooks/useApi.js');
  const hook = Function('runMutation', 'useState', code.slice(code.indexOf('export function useApiMutation')).replace('export ', '') + ';return useApiMutation')(runMutation, () => [null, () => {}]);
  for (const action of ['post', 'cancel', 'receipt']) {
    const events = [];
    const mutation = hook(async () => action, { onSuccess: async value => { await Promise.resolve(); events.push(value); } });
    assert.equal(await mutation.mutateAsync(id, { onSuccess: () => events.push('done') }).unwrap(), action);
    assert.deepEqual(events, [action, 'done']);
  }
  let refreshed = false;
  await assert.rejects(runMutation(async () => { throw Error('failed'); }, id, { onSuccess: () => { refreshed = true; } }), /failed/);
  assert.equal(refreshed, false);
});

test('F02 F20 concurrent shortcuts and failed PDF retry create just one invoice', async () => {
  let writes = 0;
  const sale = saleSession();
  const create = async () => {
    writes++;
    return persistedInvoice({ data: { id } }, 'c', async () => ({ totalAmount: '345.50' }));
  };
  const first = sale.submit(create, async () => { throw Error('PDF'); });
  await sale.submit(create, null);
  await assert.rejects(first, /PDF/);
  assert.equal(sale.saved.totalAmount, 345.5);
  await sale.submit(create, async invoiceId => assert.equal(invoiceId, id));
  await sale.submit(create, null);
  assert.equal(writes, 1);
  const unknown = await persistedInvoice({ id }, 'c', async () => { throw Error('offline'); });
  assert.equal(unknown.id, id);
  assert.ok(Number.isNaN(unknown.totalAmount));
});

test('F20 failed creates unlock and drafts are scoped to company, operator and source', async () => {
  const sale = saleSession();
  await assert.rejects(sale.submit(async () => { throw Error('failed'); }, null));
  assert.equal(sale.busy, false);
  const key = draftKey('a', 'u', 'new');
  for (const other of [draftKey('b','u','new'), draftKey('a','v','new'), draftKey('a','u',id)]) assert.notEqual(other, key);
  assert.equal(draftKey(null, 'u', 'new'), null);
  const modal = source('features/sales/components/InvoiceFormModal.jsx');
  assert.match(modal, /dirty && !window.confirm/);
  assert.match(modal, /sessionStorage.removeItem\(storageKey\)/);
  assert.match(modal, /setItems\(draft.items\)/);
});

test('F03 only posted balances allocate and confirmed receipt posts refresh both views', async t => {
  const invoice = { id, customerId: 'c', status: 'POSTED', outstandingAmount: '14.5' };
  assert.equal(receiptFor({ ...invoice, status: 'DRAFT' }), null);
  assert.equal(receiptFor({ ...invoice, outstandingAmount: 0 }), null);
  assert.deepEqual(receiptFor(invoice).allocations, [{ salesInvoiceId: id, allocatedAmount: 14.5 }]);
  const receipt = source('features/finance/components/ReceiptVoucherFormModal.jsx');
  assert.match(receipt, /collection && name === 'receiptAmount'/);
  assert.match(receipt, /allocatedAmount: value/);
  for (const file of ['sales/pages/SalesInvoices', 'sales/pages/SalesInvoiceDetails', 'finance/pages/GeneralLedger']) {
    assert.match(source('features/' + file + '.jsx'), /useReceiptRefresh\(\(\) =>/);
  }
  const original = globalThis.window;
  Reflect.set(globalThis, 'window', new globalThis.EventTarget());
  try {
    const views = [];
    const off = ['invoice','ledger'].map(view => watchReceiptPosts(() => views.push(view)));
    const post = t.mock.method(client, 'post', async () => ({ data: {} }));
    await receiptVouchersApi.postReceipt(id);
    assert.equal(post.mock.calls[0].arguments[0], '/api/account/receipts/' + id + '/post');
    post.mock.mockImplementation(async () => { throw Error('rejected'); });
    await assert.rejects(receiptVouchersApi.postReceipt(id));
    assert.deepEqual(views, ['invoice','ledger']);
    off.forEach(stop => stop());
  } finally {
    if (original === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Reflect.set(globalThis, 'window', original);
  }
});

test('F18 shop midnight, fiscal boundary, calendar due date and zone fallback', () => {
  const instant = new Date('2026-03-31T19:00:00Z');
  assert.equal(businessDate(undefined, 0, instant), '2026-04-01');
  assert.equal(businessDate('invalid', 30, instant), '2026-05-01');
  const zone = selectBusinessZone({ auth: { organization: { timezone: 'America/New_York' } } });
  assert.equal(businessDate(zone, 0, instant), '2026-03-31');
  assert.equal(businessDate(undefined, 0, new Date('2026-12-20T19:00:00Z')), '2026-12-21');
});

test('F19 invalid values cannot be defaulted into a sale', () => {
  const form = { exchangeRate: 1, receivedAmount: 0, freightCharges: 0, otherCharges: 0 };
  const item = { itemId: id, quantity: 1, unitPrice: 5, discountPercentage: 0 };
  for (const value of ['', ' ', '2x', Infinity, NaN, null, -1]) {
    for (const field of Object.keys(form)) assert.ok(Object.keys(invoiceAmounts({ ...form, [field]: value }, [item]).errors).length);
    for (const field of ['quantity','unitPrice','discountPercentage']) assert.ok(invoiceAmounts(form, [{ ...item, [field]: value }]).errors.items);
  }
  const decimal = invoiceAmounts({ ...form, freightCharges: '0.20', otherCharges: '0.05' },
    [{ ...item, unitPrice: '10', quantity: '1.5', discountPercentage: 25, taxAmount: 2 }]);
  assert.equal(decimal.totals.grandTotal, 14);
  assert.equal(decimal.totals.roundOff, 0.5);
  assert.equal(decimal.fields.freightCharges, 0.2);
  for (const [price, total] of [['10.49',10], ['10.50',11], ['10.51',11]]) {
    const sale = invoiceAmounts(form, [{ ...item, unitPrice: price }, { itemId: '', unitPrice: 500 }]);
    assert.deepEqual(sale.errors, {});
    assert.equal(sale.lines.length, 1);
    assert.equal(sale.lines[0].unitPrice, sale.totals.subtotal);
    assert.equal(sale.totals.grandTotal, total);
  }
});

test('F27 sales transitions use POST and named credit updates use one wrapper', async t => {
  const post = t.mock.method(client, 'post', async () => ({ data: {} }));
  for (const [action, path] of Object.entries({ approve: 'approve', reject: 'reject', postToGL: 'post', cancel: 'cancel' })) {
    await salesInvoicesApi[action](id);
    assert.equal(post.mock.calls.at(-1).arguments[0], '/api/account/sales/invoices/' + id + '/' + path);
  }
  for (const file of ['api/account/salesInvoices.js','api/sales-crm/sales.api.js','features/workflows/services/workflowService.js']) {
    assert.doesNotMatch(source(file), /sales\/invoices[^\n]+(mark-paid|partial-payment)/);
  }
  const put = t.mock.method(client, 'put', async () => ({ data: {} }));
  await creditNotesApi.updateCreditNote({ id, data: { id, amount: 12 } });
  assert.deepEqual(put.mock.calls[0].arguments.slice(0,2), ['/api/account/credit-notes/' + id, { data: { amount: 12 } }]);
});
