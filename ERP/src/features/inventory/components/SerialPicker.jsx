import React, { useState } from 'react';
import { useProductSerialList } from '../../../api/inventory/hooks/useProductSerial';
import { validSerial } from '../stockEntry.js';

export default function SerialPicker({ entry, onSelect }) {
  const [serialSearch, setSerialSearch] = useState('');
  const { productSerials, isLoading: serialBusy, error: serialError, refetch: retrySerial } = useProductSerialList(
    { productId: entry.productId, serialNumber: serialSearch.trim() },
    { page: 0, size: 50 },
    {}
  );
  const serials = serialError ? [] : productSerials.filter((row) => validSerial(row, entry));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <label className="block text-[11px] font-medium text-[var(--color-text-muted)]">
        Find serial number
        <input
          type="text"
          placeholder="Filter serial…"
          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none focus:border-[var(--color-primary)]"
          value={serialSearch}
          onChange={(event) => {
            setSerialSearch(event.target.value);
            onSelect('');
          }}
        />
      </label>
      <label className="block text-[11px] font-medium text-[var(--color-text-muted)]">
        Serial number (required)
        <select
          className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none focus:border-[var(--color-primary)]"
          value={entry.serialId || ''}
          disabled={serialBusy}
          onChange={(event) => onSelect(event.target.value)}
          required
        >
          <option value="">
            {serialBusy ? 'Loading…' : serials.length ? 'Select serial' : 'No matching serials'}
          </option>
          {serials.map((row) => (
            <option key={row.id} value={row.id}>
              {row.serialNumber}
            </option>
          ))}
        </select>
      </label>
      {serialError && (
        <button
          type="button"
          onClick={() => retrySerial().catch(() => {})}
          className="text-[11px] text-[var(--color-primary)] hover:underline sm:col-span-2 text-left"
        >
          Retry serials
        </button>
      )}
    </div>
  );
}
