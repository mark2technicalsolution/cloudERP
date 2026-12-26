export const requiresBatch = type => ['BATCH', 'BATCH_AND_SERIAL'].includes(type);

export const requiresSerial = type => ['SERIAL', 'BATCH_AND_SERIAL'].includes(type);

export function validSerial(row, entry) {
  return !!row.id && row.productId === entry.productId && (!entry.batchId || row.batchId === entry.batchId);
}
