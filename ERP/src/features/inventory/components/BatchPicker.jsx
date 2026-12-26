import React from 'react';
import { useProductBatchList } from '../../../api/inventory/hooks/useProductBatch';

export default function BatchPicker({ entry, onSelect }) {
  const { productBatches, isLoading: batchBusy, error: batchError, refetch: retryBatch } = useProductBatchList(
    { productId: entry.productId },
    { page: 0, size: 50 },
    { skip: !entry.productId }
  );

  const batches = batchError
    ? []
    : (productBatches || []).filter((b) => !entry.productId || b.productId === entry.productId);

  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-medium text-[var(--color-text-muted)]">
        Batch (required)
        <select
          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none focus:border-[var(--color-primary)]"
          value={entry.batchId || ''}
          disabled={batchBusy}
          onChange={(e) => onSelect(e.target.value)}
          required
        >
          <option value="">
            {batchBusy ? 'Loading batches…' : batches.length ? 'Select batch' : 'No matching batches'}
          </option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.batchNumber || b.batchNo || b.id}
              {b.expiryDate ? ` (Exp: ${String(b.expiryDate).slice(0, 10)})` : ''}
            </option>
          ))}
        </select>
      </label>
      {batchError && (
        <button
          type="button"
          onClick={() => retryBatch().catch(() => {})}
          className="text-[11px] text-[var(--color-primary)] hover:underline"
        >
          Retry batches
        </button>
      )}
    </div>
  );
}
