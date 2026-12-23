export function adjustmentDraft(stock, adjustmentDate) {
  return {
    adjustmentNo: '', adjustmentDate, reason: 'Stock Correction', remarks: '', status: 'DRAFT',
    warehouseId: stock?.warehouseId ?? '',
    locationId: stock?.locationId ?? stock?.warehouseLocationId ?? '',
    productId: stock?.productId ?? '',
    batchId: stock?.batchId ?? '',
    serialId: stock?.serialId ?? '',
    adjustmentType: 'ADJUSTMENT_IN',
    // The operator must enter the difference, never the current balance.
    quantity: stock ? '' : 1,
    unitCost: Number(stock?.averageCost ?? 0),
  };
}
