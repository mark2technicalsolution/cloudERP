export function loadedSelection(rows, selection) {
  if (!selection.length) return rows;
  const ids = new Set(selection.map(item => item?.id ?? item));
  return rows.filter(row => ids.has(row.id));
}

function cell(value) {
  const text = String(value ?? '');
  const prefix = typeof value === 'string' && /^\s*[=+@-]/.test(text) ? "'" : '';
  return '"' + prefix + text.replace(/"/g, '""') + '"';
}

export function inventoryCsv(rows, stock) {
  const headers = stock ? ['Product', 'Warehouse', 'Location', 'Quantity', 'Reserved', 'Available', 'Avg Cost', 'Stock Value']
    : ['SKU', 'Product', 'Type', 'Status', 'Standard Cost', 'Selling Price'];
  const values = rows.map(row => stock
    ? [row.productName || row.productId, row.warehouseName || row.warehouseId, row.locationName || row.locationId,
       row.quantity, row.reservedQuantity, row.availableQuantity, row.averageCost, row.stockValue]
    : [row.sku, row.productName, row.productType, row.status, row.standardCost, row.sellingPrice]);
  return [headers, ...values].map(line => line.map(cell).join(',')).join('\r\n');
}

export function downloadLoaded(rows, stock) {
  if (!rows.length) throw new Error('No loaded rows');
  const link = document.createElement('a');
  link.download = (stock ? 'inventory' : 'products') + '-loaded.csv';
  link.href = URL.createObjectURL(new Blob(['\uFEFF', inventoryCsv(rows, stock)], { type: 'text/csv;charset=utf-8' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
