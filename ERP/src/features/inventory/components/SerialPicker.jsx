import React, { useState } from 'react';
import { useProductSerialList } from '../../../api/inventory/hooks/useProductSerial';
import { validSerial } from '../stockEntry.js';

export default function SerialPicker({ entry, onSelect }) {
  const [serialSearch, setSerialSearch] = useState('');
  const { productSerials, isLoading: serialBusy, error: serialError, refetch: retrySerial } = useProductSerialList(
    { productId: entry.productId, serialNumber: serialSearch.trim() },
    { page: 0, size: 50 }, {}
  );
  const serials = serialError ? [] : productSerials.filter(row => validSerial(row, entry));

  return (
    <div className="col-span-full space-y-2">
      <label className="block">Find serial number
        <input className="input-field" value={serialSearch} onChange={event => {
          setSerialSearch(event.target.value);
          onSelect('');
        }} />
      </label>
      <label className="block">Serial number (required)
        <select className="input-field" value={entry.serialId || ''} disabled={serialBusy}
          onChange={event => onSelect(event.target.value)} required>
          <option value="">{serialBusy ? 'Loading…' : serials.length ? 'Select serial' : 'No matching serials'}</option>
          {serials.map(row => <option key={row.id} value={row.id}>{row.serialNumber}</option>)}
        </select>
      </label>
      {serialError && <button type="button" onClick={() => retrySerial().catch(() => {})}>Retry serials</button>}
    </div>
  );
}
