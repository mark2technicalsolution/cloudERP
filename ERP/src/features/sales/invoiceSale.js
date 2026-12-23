function numeric(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return NaN;
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

export function invoiceAmounts(form, items) {
  const lines = items.filter(row => row.itemId && String(row.itemId).trim()).map(row => ({
    ...row, quantity: numeric(row.quantity), unitPrice: numeric(row.unitPrice),
    discountPercentage: numeric(row.discountPercentage)
  }));
  const exchangeRate = numeric(form.exchangeRate);
  const receivedAmount = numeric(form.receivedAmount);
  const freightCharges = numeric(form.freightCharges);
  const otherCharges = numeric(form.otherCharges);
  let subtotal = 0;
  let tax = 0;
  const errors = {};
  for (const line of lines) {
    const { quantity, unitPrice, discountPercentage } = line;
    const gross = quantity * unitPrice;
    const amount = gross - gross * discountPercentage / 100;
    const gst = numeric(line.taxAmount ?? 0);
    if (!(quantity > 0 && unitPrice >= 0 && discountPercentage >= 0 && discountPercentage <= 100)
        || !Number.isFinite(amount + gst)) {
      errors.items = 'Enter a positive quantity, non-negative price and discount between 0 and 100%.';
      continue;
    }
    subtotal += amount;
    tax += gst;
  }
  if (!(exchangeRate > 0)) errors.exchangeRate = 'Enter a positive exchange rate.';
  if (!(receivedAmount >= 0)) errors.receivedAmount = 'Enter a non-negative received amount.';
  if (!(freightCharges >= 0 && otherCharges >= 0)) errors.charges = 'Enter non-negative freight and other charges.';
  const before = subtotal + tax + freightCharges + otherCharges;
  if (!Number.isFinite(before)) errors.total = 'Check invoice amounts.';
  // Round half up even when decimal addition lands one binary ULP below .50.
  const grandTotal = Number.isFinite(before) ? Math.round(before + Number.EPSILON * before) : 0;
  return {
    errors, lines, fields: { exchangeRate, receivedAmount, freightCharges, otherCharges },
    totals: { taxableAmount: subtotal, subtotal, tax, grandTotal, roundOff: grandTotal - before }
  };
}

export async function persistedInvoice(result, customerId, load) {
  let invoice = result?.data ?? result;
  const id = invoice?.id || invoice?.invoiceId;
  if (id && !Number.isFinite(numeric(invoice.totalAmount ?? invoice.grandTotal))) {
    try {
      const detail = await load(id);
      invoice = { ...invoice, ...(detail?.data ?? detail) };
    } catch {
      // Creation succeeded. Retain the ID for printing even if totals are unavailable.
    }
  }
  const totalAmount = numeric(invoice?.totalAmount ?? invoice?.grandTotal);
  const outstandingAmount = numeric(invoice?.outstandingAmount ?? (totalAmount - numeric(invoice?.receivedAmount ?? 0)));
  return { ...invoice, id, customerId: invoice?.customerId || customerId, totalAmount, outstandingAmount };
}

export function receiptFor(invoice) {
  const amount = numeric(invoice?.outstandingAmount);
  if (!invoice?.id || !invoice.customerId || !(amount > 0) || invoice.paymentStatus === 'PAID'
      || !['POSTED', 'PARTIALLY_PAID'].includes(invoice.status)) return null;
  return {
    customerId: invoice.customerId, receiptAmount: amount,
    allocations: [{ salesInvoiceId: invoice.id, allocatedAmount: amount }]
  };
}

export function saleSession() {
  let busy = false;
  let saved;
  return {
    get busy() { return busy; },
    get saved() { return saved; },
    async submit(create, preview) {
      if (busy || (saved && !preview)) return;
      busy = true;
      try {
        if (!saved) saved = await create();
        if (saved?.id && preview) await preview(saved.id);
      } finally {
        busy = false;
      }
    }
  };
}

export function draftKey(company, user, source) {
  return company && user ? JSON.stringify(['invoice-v1', company, user, source]) : null;
}
