import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { matchRoutes, resolvePath } from 'react-router-dom';
import client from '../../api/common/client.js';
import { openingStocksApi } from '../../api/inventory/openingStocks.js';
import { productsApi } from '../../api/inventory/products.js';
import { gstReportsApi } from '../../api/account/reports/gst.js';
import { collectPages, completeQuery, receiptParams, receiptPage, reorderLevel, lowStock } from '../../utils/reportPages.js';
import { workspacePath, workspaceCrumbs } from '../workspace.js';
import { latestReport, sameReport } from '../../features/gst-reports/hooks/reportRequest.js';
import { loadedSelection, inventoryCsv } from '../../features/inventory/loadedExport.js';
import { requiresSerial, validSerial } from '../../features/inventory/stockEntry.js';

const root = new URL('../../', import.meta.url);
const source = file => readFileSync(new URL(file, root), 'utf8');
const inventory = name => source('features/inventory/pages/' + name + '.jsx');
const accounts = source('routes/SharedAccountsRoutes.jsx');
const routes = source('routes/AppRoutes.jsx');

test('F06 date keys and match on second page before sorting and slicing', async () => {
  assert.deepEqual(receiptParams({ grnDateFrom: '2026-01-01', grnDateTo: '2026-01-31' }, ' PO '),
    { fromDate: '2026-01-01', toDate: '2026-01-31', search: 'PO' });
  const rows = await collectPages(page => ({ data: { content: page === 0
    ? [{ id: 1, vendorName: 'Z' }]
    : [{ id: 2, vendor: { vendorName: 'A' }, vehicleNumber: 'KA123', deliveryNoteNumber: 'DN32' }],
    page: { totalPages: 2, totalElements: 2 } } }));
  const result = receiptPage(rows, { transporter: 'ka', deliveryNote: '32' }, 'vendor', 'asc', {}, 0, 1);
  assert.equal(result.totalElements, 1);
  assert.equal(result.rows[0].id, 2);
  assert.equal(receiptPage(rows, {}, 'vendor', 'asc', {}, 0, 1).rows[0].id, 2);
  assert.equal(receiptPage(rows, {}, 'vendor', 'asc', {}, 1, 1).rows[0].id, 1);
});

test('F07 older responses cannot replace the applied GST snapshot and errors clear data', async () => {
  const run = latestReport();
  const shown = [];
  const publish = state => shown.push(state);
  const old = run(async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    return [1];
  }, { month: 1 }, publish);
  await run(async () => [2], { month: 2 }, publish);
  await old;
  assert.deepEqual(shown.at(-1).data, [2]);
  assert.equal(sameReport(shown.at(-1).snapshot, { month: 3 }), false);
  await run(async () => { throw Error('offline'); }, { month: 3 }, publish);
  assert.equal(shown.at(-1).error, 'offline');
  assert.equal(shown.at(-1).data, null);
  await run(async () => [3], { month: 3 }, publish);
  assert.equal(sameReport(shown.at(-1).snapshot, { month: 3 }), true);
  assert.match(source('features/gst-reports/pages/Gstr1Page.jsx'), /isOpen=\{!!data && isExportModalOpen\}/);
});

test('F07 sends the applied filter, sort and page separately', async t => {
  const post = t.mock.method(client, 'post', async () => ({ data: {} }));
  await gstReportsApi.getGstr1({ page: 2, size: 20, sortBy: 'gstin', sortDirection: 'ASC', fromDate: '2026-03-01' });
  assert.deepEqual(post.mock.calls[0].arguments[1], {
    filters: { fromDate: '2026-03-01' }, pagination: { page: 2, size: 20 }, sort: { field: 'gstin', direction: 'ASC' }
  });
});

test('F09 complete stock overview includes a second warehouse and distinguishes unset from zero', async () => {
  const rows = await collectPages(page => ({
    data: [{ id: page, warehouseId: 'w' + page, quantity: 0, reorderLevel: page ? 0 : null }],
    pagination: { totalElements: 2, totalPages: 2 }
  }));
  assert.equal(reorderLevel(rows[0]), null);
  assert.deepEqual(rows.filter(lowStock).map(row => row.warehouseId), ['w1']);
  assert.equal(lowStock({ quantity: 5 }), false);
  assert.doesNotMatch(inventory('InventoryDashboard'), /filteredStock\.slice|reorderPoint \?\? 10/);
  assert.match(inventory('InventoryDashboard'), /Reorder level not set/);
  assert.match(source('api/inventory/inventory.api.js'), /'filter.warehouseId': warehouseId/);
});

test('F06 F09 incomplete or repeated pages cannot produce valid totals', async () => {
  await assert.rejects(collectPages(() => ({ content: [{ id: 1 }], totalPages: 2 })), /repeated/);
  const result = await completeQuery(page => page ? { error: Error('offline') }
    : { data: { content: [{ id: 1 }], totalPages: 2 } });
  assert.ok(result.error);
  assert.equal(result.data, undefined);
});

test('F10 list, detail and back preserve all three payment mounts', () => {
  for (const base of ['/', '/accounts/', '/company/shop/accounts/']) {
    for (const target of ['transactions/payments', 'transactions/payment-vouchers']) {
      assert.equal(accounts.split('}' + target + '`').length - 1, 1);
      assert.ok(accounts.includes("'" + target + "/:id'"));
      const list = base + target;
      const detail = resolvePath('42', list).pathname;
      assert.equal(matchRoutes([{ path: list + '/:id' }], detail)[0].params.id, '42');
      assert.equal(resolvePath('..', detail).pathname, list);
    }
  }
  assert.match(source('config/shortcutConfig.js'), /route: '\/accounts\/transactions\/payment-vouchers'/);
  assert.match(source('features/purchase/pages/PaymentVoucherDetails.jsx'), /relative: 'path'/);
});

test('F11 all account redirects preserve the explicit company', () => {
  const matches = [...accounts.matchAll(/AccountRedirect path=\{prefix \+ '([^']+)'/g)];
  assert.ok(matches.length >= 10);
  for (const [, path] of matches) {
    assert.equal(workspacePath('44', 'accounts/' + path), '/company/44/accounts/' + path);
    assert.equal(workspacePath(null, path), '/' + path);
  }
  assert.doesNotMatch(accounts, /toPath\(/);
});

test('F14 supported confirmations wait for the decision and preserve the ID', async () => {
  let checks = 0;
  for (const file of readdirSync(new URL('features/inventory/pages/', root))) {
    if (!file.endsWith('.jsx')) continue;
    const code = source('features/inventory/pages/' + file);
    assert.doesNotMatch(code, /^\s*confirmDialog\(/m);
    for (const [, args, body] of code.matchAll(/const handle(?:Delete|Release|Reverse) = async \((.*?)\) => \{([\s\S]*?)\n  \};/g)) {
      if (!body.includes('if (!await confirmDialog')) continue;
      const mutation = body.match(/await (\w+)\.mutateAsync\(id\)/);
      assert.ok(mutation, file);
      const calls = [];
      let allow = false;
      const action = Function('confirmDialog', mutation[1], 'dispatch', 'addAlert', 'refetch', 'retry',
        'return async (' + args + ') => {' + body + '}')(async options => {
        assert.match(options.title, /Delete|Reverse|Release/);
        assert.match(options.message, /Are you sure/);
        return allow;
      }, { mutateAsync: async id => calls.push(id) }, () => {}, value => value, () => {}, () => {});
      await action('a');
      assert.deepEqual(calls, []);
      allow = true;
      await action('b');
      assert.deepEqual(calls, ['b'], file);
      checks++;
    }
  }
  assert.equal(checks, 13);
});

test('F14 unsupported inventory actions have no delete transport', () => {
  for (const name of ['inventoryCostLayers','openingStocks','stockAdjustments','stockMovementLines','stockMovements','stockReservations','stockTransfers']) {
    const api = source('api/inventory/' + name + '.js');
    assert.doesNotMatch(api, /apiClient\.delete/);
    if (/Movement|CostLayer/.test(name)) assert.doesNotMatch(api, /apiClient\.post/);
  }
});

test('F15 serial selection is scoped to product and batch, with no client approver', async t => {
  assert.ok(requiresSerial('SERIAL') && requiresSerial('BATCH_AND_SERIAL'));
  assert.equal(requiresSerial('NONE'), false);
  const row = { id: 's', productId: 'p', batchId: 'b' };
  assert.ok(validSerial(row, row));
  assert.equal(validSerial(row, { ...row, productId: 'x' }), false);
  assert.equal(validSerial(row, { ...row, batchId: 'x' }), false);
  const post = t.mock.method(client, 'post', async () => ({ data: {} }));
  await openingStocksApi.create({ lines: [{ serialId: row.id }], approvedBy: 'user', approvedAt: 'now' });
  const body = JSON.parse(JSON.stringify(post.mock.calls[0].arguments[1]));
  assert.deepEqual(body.data, { lines: [{ serialId: 's' }] });
  for (const name of ['StockTracking', 'OpeningStockDetails']) assert.doesNotMatch(inventory(name), /approvedBy:|approvedAt:/);
});

test('F16 opening stock verifies matches across pages when filters are ignored', async t => {
  t.mock.method(client, 'get', async url => {
    const query = new URL(url, 'https://erp.invalid').searchParams;
    const page = Number(query.get('pageable.page'));
    assert.equal(query.has('filter.searchKey'), false);
    assert.equal(query.has('filter.openingStockNo'), true);
    return { data: { data: [{ id: page, openingStockNo: 'OS-' + page }], pagination: { totalPages: 2 } } };
  });
  const result = await openingStocksApi.getList({ openingStockNo: 'os-1' }, { size: 1 });
  assert.equal(result.data[0].id, 1);
  assert.equal(result.pagination.totalElements, 1);
  const empty = await openingStocksApi.getList({ openingStockNo: 'missing' });
  assert.equal(empty.data.length, 0);
  assert.match(inventory('OpeningStockManagement'), /No matching opening stock documents/);
});

test('F17 current page CSV counts and escapes selected and loaded records only', () => {
  const rows = [{ id: 'a', productName: 'Tea, "A"' }, { id: 'b', sku: '=VALUE()' }];
  for (const stock of [true, false]) {
    assert.equal(inventoryCsv(loadedSelection(rows, []), stock).split('\r\n').length, 3);
    const selected = loadedSelection(rows, ['a', 'other-page']);
    assert.equal(inventoryCsv(selected, stock).split('\r\n').length, 2);
    assert.match(inventoryCsv(selected, stock), /"Tea, ""A"""/);
  }
  assert.match(inventoryCsv(rows, false), /'=VALUE/);
  for (const name of ['StockTracking','ProductManagement']) assert.match(inventory(name), /onExportCustom=/);
});

test('F21 delivery placeholders stay hidden and browser printing remains', () => {
  for (const name of ['CreditNote','DebitNote','ReceiptVoucher']) {
    const detail = source('features/finance/pages/' + name + 'Details.jsx');
    assert.doesNotMatch(detail, /alert\([^)]*coming soon/i);
    assert.match(detail, /window\.print\(\)/);
  }
});

test('F22 query cleanup aborts product transport and rejected effects expose errors', async t => {
  const hook = source('hooks/useApi.js').split('export function useApiQuery')[1].split('export function useInventoryUpdate')[0];
  const effects = [];
  const states = [];
  const useQuery = Function('useState','useRef','useCallback','useEffect','return function useApiQuery' + hook)(
    initial => [initial, value => states.push(value)], current => ({ current }), fn => fn, effect => effects.push(effect));
  const get = t.mock.method(client, 'get', async () => { throw Error('offline'); });
  useQuery(productsApi.getList, [{}, { page: 0 }], { withSignal: true });
  const cleanups = effects.map(effect => effect());
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.ok(states.some(value => value?.message === 'offline'));
  const signal = get.mock.calls[0].arguments[1].signal;
  assert.equal(signal.aborted, false);
  cleanups.forEach(cleanup => cleanup?.());
  assert.equal(signal.aborted, true);
  assert.match(inventory('ProductManagement'), /Showing previously loaded products/);
});

test('F24 structural breadcrumbs stay plain and missing company pages have scoped recovery', () => {
  const crumbs = workspaceCrumbs('/company/shop/accounts/transactions/sales/42');
  assert.deepEqual(crumbs.map(c => c.url), ['/company/shop/accounts/dashboard', null, '/company/shop/accounts/transactions/sales', null]);
  assert.match(routes, /path="\*" element=\{<CompanyNotFound/);
  assert.match(routes, /workspacePath\(companyId, 'dashboard'\)/);
});

test('F26 dashboard, invoice detail patterns and vendor mapping have a single owner', () => {
  assert.equal(routes.split('path="/dashboard"').length - 1, 1);
  assert.equal(routes.split('path="/accounts/dashboard"').length - 1, 1);
  assert.match(accounts, /company && <Route path=.*dashboard/);
  assert.doesNotMatch(source('routes/SharedInventoryRoutes.jsx'), /path=.*\}dashboard`/);
  assert.equal([...accounts.matchAll(/sales\/invoices\/:\w+`/g)].length, 1);
  assert.equal([...source('utils/moduleAccess.js').matchAll(/^\s*vendors:/gm)].length, 1);
});
