import React, { useState, useMemo } from 'react';
import { Save, AlertCircle } from 'lucide-react';
import ProductCombobox from './ProductCombobox';
import CustomSelect from '../../../components/common/CustomSelect';
import ComboBox from '../../../components/common/ComboBox';
import {
  useWarehouseList,
  useWarehouseLocationList,
  useProductBatchList,
  useInventoryStockList,
} from '../../../api/inventory';

export default function StockReservationForm({ 
  initialData, 
  onSubmit, 
  onCancel, 
  isLoading 
}) {
  const { warehouses = [] } = useWarehouseList({}, { page: 0, size: 500 });
  const { locations = [] } = useWarehouseLocationList({}, { page: 0, size: 1000 });
  const { productBatches = [] } = useProductBatchList({}, { page: 0, size: 1000 });
  const { inventoryStocks = [] } = useInventoryStockList({}, { page: 0, size: 1000 });

  const [formData, setFormData] = useState(() => ({
    reservationNo: initialData?.reservationNo || `RES-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    productId: initialData?.productId || '',
    warehouseId: initialData?.warehouseId || '',
    locationId: initialData?.locationId || '',
    batchId: initialData?.batchId || '',
    referenceType: initialData?.referenceType || 'MANUAL',
    referenceId: initialData?.referenceId || '',
    referenceLineId: initialData?.referenceLineId || '',
    reservedQuantity: initialData?.reservedQuantity ?? 0,
    releasedQuantity: initialData?.releasedQuantity ?? 0,
    status: initialData?.status || 'ACTIVE',
    expiresAt: initialData?.expiresAt ? new Date(initialData.expiresAt).toISOString().split('T')[0] : '',
  }));

  const warehouseOptions = useMemo(
    () => (warehouses || [])
      .filter((w) => !w.isDeleted && String(w.status || '').toUpperCase() !== 'INACTIVE')
      .map((w) => ({
        value: w.id,
        label: w.warehouseName || w.name || String(w.id),
        subLabel: w.warehouseCode || w.code || 'WH',
      })),
    [warehouses]
  );

  const locationOptions = useMemo(
    () => (locations || [])
      .filter((l) => l.isActive !== false && (!formData.warehouseId || String(l.warehouseId) === String(formData.warehouseId)))
      .map((l) => ({
        value: l.id,
        label: l.locationName || l.name || String(l.id),
        subLabel: l.locationCode || l.locationType || '',
      })),
    [locations, formData.warehouseId]
  );

  const batchOptions = useMemo(
    () => (productBatches || [])
      .filter((b) => String(b.status || '').toUpperCase() === 'ACTIVE' && (!formData.productId || String(b.productId) === String(formData.productId)))
      .map((b) => ({
        value: b.id,
        label: b.batchNumber || b.batchName || String(b.id),
        subLabel: b.expiryDate ? `Exp: ${b.expiryDate}` : (b.status || ''),
      })),
    [productBatches, formData.productId]
  );

  const productStocks = useMemo(() => {
    if (!formData.productId) return [];
    return (inventoryStocks || []).filter((s) => String(s.productId) === String(formData.productId));
  }, [inventoryStocks, formData.productId]);

  const matchingStock = useMemo(() => {
    if (!formData.productId || !formData.warehouseId) return null;
    return productStocks.find((s) => {
      const sameWh = String(s.warehouseId) === String(formData.warehouseId);
      const sameLoc = !formData.locationId || String(s.locationId || '') === String(formData.locationId);
      const sameBatch = !formData.batchId || String(s.batchId || '') === String(formData.batchId);
      return sameWh && sameLoc && sameBatch;
    }) || null;
  }, [productStocks, formData.productId, formData.warehouseId, formData.locationId, formData.batchId]);

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let parsedValue = value;
    
    if (type === 'number') {
      parsedValue = value === '' ? '' : Number(value);
    }
    
    setFormData((prev) => ({ ...prev, [name]: parsedValue }));
    
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const newErrors = {};
    if (!formData.reservationNo.trim()) newErrors.reservationNo = 'Reservation No is required';
    if (!formData.productId.trim()) newErrors.productId = 'Product is required';
    if (!formData.warehouseId.trim()) newErrors.warehouseId = 'Warehouse is required';
    if (Number(formData.reservedQuantity) <= 0) newErrors.reservedQuantity = 'Reserved quantity must be positive';
    if (formData.referenceType !== 'MANUAL') {
      if (formData.referenceId?.trim() && !UUID_RE.test(formData.referenceId.trim())) {
        newErrors.referenceId = 'Must be a valid UUID (leave blank if unused)';
      }
      if (formData.referenceLineId?.trim() && !UUID_RE.test(formData.referenceLineId.trim())) {
        newErrors.referenceLineId = 'Must be a valid UUID (leave blank if unused)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      const cleanUuid = (val) => (val && String(val).trim() ? String(val).trim() : undefined);
      const payload = {
        reservationNo: formData.reservationNo.trim(),
        productId: cleanUuid(formData.productId),
        warehouseId: cleanUuid(formData.warehouseId),
        locationId: cleanUuid(formData.locationId),
        batchId: cleanUuid(formData.batchId),
        referenceType: formData.referenceType || 'MANUAL',
        referenceId: cleanUuid(formData.referenceId),
        referenceLineId: cleanUuid(formData.referenceLineId),
        reservedQuantity: Number(formData.reservedQuantity) || 0,
        releasedQuantity: Number(formData.releasedQuantity) || 0,
        status: formData.status || 'ACTIVE',
        expiresAt: formData.expiresAt
          ? (formData.expiresAt.includes('T') ? formData.expiresAt : `${formData.expiresAt}T00:00:00`)
          : undefined,
      };
      onSubmit(payload);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full bg-white dark:bg-card-dark">
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        
        {/* Reservation Info */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-zinc-800 border-b border-zinc-100 dark:border-[#2A2F3D] pb-2">Reservation Info</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Reservation No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="reservationNo"
                value={formData.reservationNo}
                onChange={handleChange}
                disabled={!!initialData}
                className={`w-full h-9 px-3 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 transition-colors outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.reservationNo ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                } disabled:bg-zinc-50 disabled:text-zinc-500`}
                autoFocus={!initialData}
              />
              {errors.reservationNo && (
                <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={12} /> {errors.reservationNo}
                </p>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Status</label>
              <CustomSelect
                name="status"
                value={formData.status}
                onChange={handleChange}
                options={[
                  { value: 'ACTIVE', label: 'Active' },
                  { value: 'CONSUMED', label: 'Consumed' },
                  { value: 'RELEASED', label: 'Released' },
                  { value: 'EXPIRED', label: 'Expired' },
                ]}
                size="md"
                className="w-full"
              />
            </div>
            
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Expires At</label>
              <input
                type="date"
                name="expiresAt"
                value={formData.expiresAt}
                onChange={handleChange}
                className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Location & Product */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-zinc-800 border-b border-zinc-100 dark:border-[#2A2F3D] pb-2">Target Stock</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-zinc-50/50 p-4 rounded-lg border border-zinc-100">
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Product <span className="text-rose-500">*</span>
              </label>
              <ProductCombobox
                value={formData.productId}
                onChange={(val) => {
                  const pid = val || '';
                  const matchingBatches = (productBatches || []).filter(
                    (b) => String(b.status || '').toUpperCase() === 'ACTIVE' && String(b.productId) === String(pid)
                  );
                  setFormData((prev) => ({
                    ...prev,
                    productId: pid,
                    batchId: matchingBatches.length === 1 ? matchingBatches[0].id : '',
                  }));
                  if (errors.productId) setErrors((prev) => ({ ...prev, productId: null }));
                }}
                error={Boolean(errors.productId)}
                required
              />
              {errors.productId && (
                <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={12} /> {errors.productId}
                </p>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Batch</label>
              <ComboBox
                value={formData.batchId}
                onChange={(val) => setFormData((prev) => ({ ...prev, batchId: val || '' }))}
                options={batchOptions}
                placeholder="Search batch..."
                inputClassName="w-full h-9 pl-8 pr-8 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Warehouse <span className="text-rose-500">*</span>
              </label>
              <ComboBox
                value={formData.warehouseId}
                onChange={(val) => {
                  const whId = val || '';
                  const whLocs = (locations || []).filter(
                    (l) => l.isActive !== false && String(l.warehouseId) === String(whId)
                  );
                  setFormData((prev) => ({
                    ...prev,
                    warehouseId: whId,
                    locationId: whLocs.length === 1 ? whLocs[0].id : '',
                  }));
                  if (errors.warehouseId) setErrors((prev) => ({ ...prev, warehouseId: null }));
                }}
                options={warehouseOptions}
                placeholder="Search warehouse..."
                error={Boolean(errors.warehouseId)}
                required
                inputClassName={`w-full h-9 pl-8 pr-8 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 transition-colors outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.warehouseId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.warehouseId && (
                <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={12} /> {errors.warehouseId}
                </p>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Location</label>
              <ComboBox
                value={formData.locationId}
                onChange={(val) => setFormData((prev) => ({ ...prev, locationId: val || '' }))}
                options={locationOptions}
                placeholder="Search location..."
                inputClassName="w-full h-9 pl-8 pr-8 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {formData.productId && (
              <div className="sm:col-span-2 pt-1">
                {matchingStock ? (
                  <div className="px-3 py-2 rounded-md border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-500/10 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-[#34C38F] flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      Stock available: {matchingStock.availableQuantity ?? matchingStock.quantity ?? 0} units
                    </span>
                    <span className="text-[11px] text-emerald-700/80 dark:text-[#34C38F]/80 truncate">
                      {[matchingStock.warehouseName, matchingStock.locationName].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                ) : productStocks.length > 0 ? (
                  <div className="px-3 py-2.5 rounded-md border border-amber-200 bg-amber-50/70 dark:bg-amber-500/10 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-300 space-y-2">
                    <p className="font-semibold">
                      {formData.warehouseId
                        ? 'No stock record at the selected warehouse/location. Click an in-stock location:'
                        : 'Select an in-stock location:'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {productStocks.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              warehouseId: s.warehouseId || '',
                              locationId: s.locationId || '',
                              batchId: s.batchId || '',
                            }));
                            setErrors((prev) => ({ ...prev, warehouseId: null }));
                          }}
                          className="px-2 py-1 rounded border border-amber-300/80 bg-white dark:bg-[#161922] hover:border-[var(--color-primary)] text-[11px] font-medium text-zinc-800 dark:text-[#E6E8EE] transition-colors"
                        >
                          {s.warehouseName || 'Warehouse'}
                          {s.locationName ? ` • ${s.locationName}` : ''}
                          {' '}({s.availableQuantity ?? s.quantity ?? 0} avail)
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="px-3 py-2 rounded-md border border-rose-200 bg-rose-50/70 dark:bg-rose-500/10 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#F0616D] font-medium">
                    No inventory stock record exists for this product yet. Add Opening Stock first.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Quantities & References */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-zinc-800 border-b border-zinc-100 dark:border-[#2A2F3D] pb-2">Quantities & Reference</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Reserved Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                name="reservedQuantity"
                value={formData.reservedQuantity}
                onChange={handleChange}
                className={`w-full h-9 px-3 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 transition-colors outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.reservedQuantity ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.reservedQuantity && (
                <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                  <AlertCircle size={12} /> {errors.reservedQuantity}
                </p>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Released/Consumed Qty</label>
              <input
                type="number"
                name="releasedQuantity"
                value={formData.releasedQuantity}
                readOnly
                className="w-full h-9 px-3 rounded-md border border-zinc-200 text-xs bg-zinc-50 outline-none text-zinc-500 cursor-not-allowed"
              />
            </div>

            <div className={formData.referenceType === 'MANUAL' ? 'sm:col-span-2' : ''}>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Reference Type</label>
              <CustomSelect
                name="referenceType"
                value={formData.referenceType}
                onChange={(e) => {
                  const nextType = e?.target?.value || 'MANUAL';
                  setFormData((prev) => ({
                    ...prev,
                    referenceType: nextType,
                    ...(nextType === 'MANUAL' ? { referenceId: '', referenceLineId: '' } : {}),
                  }));
                  setErrors((prev) => ({ ...prev, referenceId: null, referenceLineId: null }));
                }}
                options={[
                  { value: 'MANUAL', label: 'Manual' },
                  { value: 'SALES_ORDER', label: 'Sales Order' },
                  { value: 'PRODUCTION_ORDER', label: 'Production Order' },
                ]}
                size="md"
                className="w-full"
              />
            </div>

            {formData.referenceType !== 'MANUAL' && (
              <>
                <div>
                  <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Reference Document ID (Optional)</label>
                  <input
                    type="text"
                    name="referenceId"
                    value={formData.referenceId}
                    onChange={handleChange}
                    placeholder="UUID (optional)"
                    className={`w-full h-9 px-3 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.referenceId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                    }`}
                  />
                  {errors.referenceId && (
                    <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                      <AlertCircle size={12} /> {errors.referenceId}
                    </p>
                  )}
                </div>
                
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Reference Line ID (Optional)</label>
                  <input
                    type="text"
                    name="referenceLineId"
                    value={formData.referenceLineId}
                    onChange={handleChange}
                    placeholder="UUID (optional)"
                    className={`w-full h-9 px-3 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.referenceLineId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                    }`}
                  />
                  {errors.referenceLineId && (
                    <p className="text-xs text-rose-500 mt-1.5 flex items-center gap-1 font-medium">
                      <AlertCircle size={12} /> {errors.referenceLineId}
                    </p>
                  )}
                </div>
              </>
            )}
            
          </div>
        </div>

      </div>

      <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-zinc-100 dark:border-[#2A2F3D] bg-zinc-50 dark:bg-[#1D212C]/50 mt-auto shrink-0">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="px-4 py-2 text-xs font-semibold text-zinc-600 bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-md hover:bg-zinc-50 hover:text-zinc-900 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary inline-flex items-center gap-2"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Save size={16} />
          )}
          {initialData ? 'Update Reservation' : 'Save Reservation'}
        </button>
      </div>
    </form>
  );
}
