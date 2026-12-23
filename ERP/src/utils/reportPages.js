export function unpackPage(response) {
  if (response?.success === false) throw new Error('List unavailable');
  const inner = response?.data ?? response;
  const rows = Array.isArray(inner) ? inner : inner?.content;
  if (!Array.isArray(rows)) throw new Error('Unexpected list response');
  const meta = inner._pageInfo ?? response.pagination ?? inner.pagination ??
    (typeof inner.page === 'object' ? inner.page : inner);
  return { rows, totalPages: meta.totalPages, total: meta.totalElements ?? meta.totalCount ?? meta.totalRecords };
}

// Some list controllers cannot filter on all fields. Only publish a complete result.
export async function collectPages(load, signal) {
  const rows = [];
  const seen = new Set();
  let expected;
  for (let page = 0; ; page++) {
    signal?.throwIfAborted();
    const part = unpackPage(await load(page));
    if (part.total != null && expected != null && part.total !== expected) throw new Error('Result changed while loading');
    expected = part.total;
    const first = part.rows[0]?.id;
    if (first != null && seen.has(first)) throw new Error('Server repeated a page');
    if (first != null) seen.add(first);
    rows.push(...part.rows);
    const last = part.totalPages != null ? page + 1 >= part.totalPages :
      part.total == null || rows.length >= part.total;
    if (last && (part.total == null || rows.length === Number(part.total))) return rows;
    if (!part.rows.length || last) throw new Error('Incomplete result');
  }
}

export async function completeQuery(fetchPage, signal) {
  try {
    const data = await collectPages(async page => {
      const result = await fetchPage(page);
      if (result.error) throw result.error;
      return result.data;
    }, signal);
    return { data };
  } catch (error) {
    return { error: { status: 'CUSTOM_ERROR', error: error.message || 'Could not load all pages' } };
  }
}

export function receiptParams(filters, search) {
  const params = {};
  if (search?.trim()) params.search = search.trim();
  if (filters.status) params.status = filters.status;
  if (filters.grnDateFrom) params.fromDate = filters.grnDateFrom;
  if (filters.grnDateTo) params.toDate = filters.grnDateTo;
  return params;
}

export function receiptPage(rows, filters, sortBy, order, warehouses, page, size) {
  const matches = (value, term) => String(value ?? '').toLowerCase().includes(term.trim().toLowerCase());
  const list = rows.filter(row =>
    (!filters.deliveryNote || matches(row.deliveryNoteNumber, filters.deliveryNote)) &&
    (!filters.transporter || matches(row.transporterName, filters.transporter) || matches(row.vehicleNumber, filters.transporter)));
  const value = row => {
    if (sortBy === 'poNumber') return row.purchaseOrder?.poNumber ?? row.poNumber;
    if (sortBy === 'vendor') return row.vendor?.vendorName ?? row.vendorName;
    if (sortBy === 'itemsCount') return row.items?.length ?? row.itemsCount ?? 0;
    if (sortBy === 'warehouse') return row.warehouseName ?? warehouses[row.warehouseId];
    return row[sortBy];
  };
  if (sortBy) list.sort((a, b) => (order === 'desc' ? -1 : 1) *
    String(value(a) ?? '').localeCompare(String(value(b) ?? ''), 'en', { numeric: true }));
  return { rows: list.slice(page * size, (page + 1) * size), totalElements: list.length, totalPages: Math.ceil(list.length / size) };
}

export function reorderLevel(row) {
  const level = row.reorderLevel ?? row.reorderPoint;
  return level != null && String(level).trim() && Number.isFinite(Number(level)) ? Number(level) : null;
}

export function lowStock(row) {
  const level = reorderLevel(row);
  const qty = row.inStock ?? row.availableQuantity ?? row.quantity;
  return level !== null && qty != null && qty <= level;
}
