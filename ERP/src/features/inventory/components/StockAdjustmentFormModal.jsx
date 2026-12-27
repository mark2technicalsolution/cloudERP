import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { businessDate, selectBusinessZone } from '../../../utils/businessDate';
import { adjustmentDraft } from '../adjustment';
import { X, Calculator } from 'lucide-react';
import CustomSelect from '../../../components/common/CustomSelect';
import { useWarehouseList } from '../../../api/inventory/hooks/useWarehouse';
import { useWarehouseLocationList } from '../../../api/inventory/hooks/useWarehouseLocation';
import { useProductList } from '../../../api/inventory/hooks/useProduct';
import { useProductBatchList } from '../../../api/inventory/hooks/useProductBatch';
import { useProductSerialList } from '../../../api/inventory/hooks/useProductSerial';
import { useStockAdjustmentCreate } from '../../../api/inventory/hooks/useStockAdjustment';
import { useKeyboardShortcuts } from '../../../context/ShortcutContext';

const ADJUSTMENT_REASONS = [
  'Stock Correction',
  'Damage',
  'Theft',
  'Expiry',
  'Promotional Use',
  'Internal Consumption',
  'Found in Warehouse',
  'Other'
];

export default function StockAdjustmentFormModal({ isOpen, onClose, onSuccess, stock = null }) {
  const submitRef = useRef(null);
  const stockAdjShortcuts = useMemo(() => (isOpen ? {
    SAVE_ACTIVE_FORM: () => submitRef.current?.({ preventDefault: () => {} }),
    EXIT_OR_CLOSE: () => onClose?.(),
  } : {}), [isOpen, onClose]);
  useKeyboardShortcuts(stockAdjShortcuts, { priority: 10 });
  const zone = useAppSelector(selectBusinessZone);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState(() => adjustmentDraft(stock, businessDate(zone)));
  const saving = useRef(false);

  const { warehouses, isLoading: isLoadingWarehouses } = useWarehouseList(
    { status: 'ACTIVE' },
    { size: 100, sort: ['warehouseName,asc'] },
    { skip: !isOpen }
  );

  const { locations, isLoading: isLoadingLocations } = useWarehouseLocationList(
    { warehouseId: formData.warehouseId, isActive: true },
    { size: 100, sort: ['locationName,asc'] },
    { skip: !isOpen || !formData.warehouseId }
  );

  const { products, isLoading: isLoadingProducts } = useProductList(
    { status: 'ACTIVE' },
    { size: 200, sort: ['productName,asc'] },
    { skip: !isOpen }
  );

  const { productBatches = [] } = useProductBatchList(
    { productId: formData.productId },
    { page: 0, size: 200 },
    { skip: !isOpen || !formData.productId }
  );

  const { productSerials = [] } = useProductSerialList(
    { productId: formData.productId },
    { page: 0, size: 200 },
    { skip: !isOpen || !formData.productId }
  );

  const selectedProduct = useMemo(
    () => (products || []).find((p) => String(p.id) === String(formData.productId)) || null,
    [products, formData.productId]
  );

  const selectedBatchDisplay = useMemo(() => {
    if (!formData.batchId) return stock?.batchNo || '';
    const match = (productBatches || []).find((b) => String(b.id) === String(formData.batchId));
    if (match) {
      const namePart = match.batchName ? ` (${match.batchName})` : '';
      const expPart = match.expiryDate ? ` · Exp ${match.expiryDate}` : '';
      return `${match.batchNumber}${namePart}${expPart}`;
    }
    return stock?.batchNo || formData.batchId;
  }, [formData.batchId, productBatches, stock?.batchNo]);

  const selectedSerialDisplay = useMemo(() => {
    if (!formData.serialId) return stock?.serialNo || '';
    const match = (productSerials || []).find((s) => String(s.id) === String(formData.serialId));
    if (match) {
      return match.serialNumber || formData.serialId;
    }
    return stock?.serialNo || formData.serialId;
  }, [formData.serialId, productSerials, stock?.serialNo]);

  const isSerialTracked = selectedProduct?.trackingType === 'BATCH_AND_SERIAL' || selectedProduct?.trackingType === 'SERIAL';

  const createMutation = useStockAdjustmentCreate();

  useEffect(() => {
    if (isOpen) {
      setError('');
      setFormData(adjustmentDraft(stock, businessDate(zone)));
    }
  }, [isOpen, stock, zone]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    let parsedValue = value;
    
    if (type === 'number') {
      parsedValue = value === '' ? '' : Number(value);
    }
    
    setFormData(prev => ({ 
      ...prev, 
      [name]: parsedValue,
      ...(name === 'warehouseId' && { locationId: '' }), // reset location if warehouse changes
      ...(name === 'productId' && { unitCost: products?.find(p => p.id === value)?.standardCost || 0 }) // auto-fill cost
    }));
  };

  const adjustmentValue = (formData.quantity || 0) * (formData.unitCost || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving.current) return;
    if (!formData.adjustmentDate || !formData.warehouseId ||
        !formData.locationId || !formData.productId || !Number.isFinite(formData.quantity) ||
        formData.quantity <= 0 || !Number.isFinite(formData.unitCost) || formData.unitCost < 0) {
      setError('Enter a date, warehouse, location, product, positive quantity and nonnegative cost.');
      return;
    }
    if (isSerialTracked && formData.serialId && Number(formData.quantity) !== 1) {
      setError('Quantity must be 1 when adjusting a specific serial number.');
      return;
    }
    saving.current = true;
    setError('');

    const mappedAdjustmentType =
      formData.adjustmentType === 'ADJUSTMENT_OUT' || formData.adjustmentType === 'DECREASE'
        ? 'DECREASE'
        : 'INCREASE';

    const payload = {
      adjustmentNo: formData.adjustmentNo?.trim() || null,
      adjustmentDate: formData.adjustmentDate ? new Date(formData.adjustmentDate).toISOString() : null,
      warehouseId: formData.warehouseId,
      locationId: formData.locationId,
      reason: formData.reason,
      remarks: formData.remarks,
      status: formData.status || 'DRAFT',
      lines: [
        {
          productId: formData.productId,
          batchId: formData.batchId || null,
          serialId: formData.serialId || null,
          adjustmentType: mappedAdjustmentType,
          quantity: formData.quantity,
          unitCost: formData.unitCost,
          adjustmentValue: adjustmentValue
        }
      ]
    };

    try {
      const saved = await createMutation.mutateAsync(payload);
      onSuccess(saved);
    } catch (error) {
      setError(error?.response?.data?.message || 'Could not create the stock adjustment.');
    } finally {
      saving.current = false;
    }
  };

  submitRef.current = handleSubmit;
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-zinc-900/60 backdrop-blur-sm p-4 sm:p-6 overflow-hidden">
      <div 
        className="bg-white dark:bg-card-dark rounded-xl shadow-sm flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-zinc-200 dark:border-border-dark"
        style={{ width: '1150px', maxWidth: 'calc(100vw - 56px)', maxHeight: 'calc(100vh - 90px)' }}
      >
        
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-zinc-200 dark:border-border-dark shrink-0 bg-white dark:bg-card-dark">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            Create Stock Adjustment
          </h2>
          <button 
            type="button"
            onClick={onClose} 
            className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-hover-dark rounded-md transition-colors active:scale-95"
            disabled={createMutation.isLoading}
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 bg-white dark:bg-card-dark flex-1 overflow-y-auto">
          <form id="adjustment-form" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* LEFT COLUMN: Header Info */}
            <div>
              <h3 className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider mb-3 border-b border-zinc-200 dark:border-border-dark pb-2">Document Details</h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Adjustment No.</label>
                  <input 
                    type="text" 
                    name="adjustmentNo"
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-900 dark:text-zinc-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                    value={formData.adjustmentNo}
                    onChange={handleChange}
                    placeholder="Auto-generated if left blank"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Date <span className="text-rose-500">*</span></label>
                  <input 
                    type="date" 
                    name="adjustmentDate"
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-900 dark:text-zinc-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors"
                    value={formData.adjustmentDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Warehouse <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="warehouseId"
                    value={formData.warehouseId}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                    required
                    disabled={!!stock || isLoadingWarehouses}
                  >
                    {stock && <option value={formData.warehouseId}>{stock.warehouseName || formData.warehouseId}</option>}
                    <option value="" disabled>Select Warehouse</option>
                    {warehouses?.map(w => (
                      <option key={w.id} value={w.id}>{w.warehouseName}</option>
                    ))}
                  </CustomSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Location <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="locationId"
                    value={formData.locationId}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                    required
                    disabled={!!stock || !formData.warehouseId || isLoadingLocations}
                  >
                    {stock && <option value={formData.locationId}>{stock.locationName || formData.locationId}</option>}
                    <option value="" disabled>Select Location</option>
                    {locations?.map(l => (
                      <option key={l.id} value={l.id}>{l.locationName}</option>
                    ))}
                  </CustomSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Reason <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="reason"
                    value={formData.reason}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                    required
                  >
                    {ADJUSTMENT_REASONS.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </CustomSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Status <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                  >
                    <option value="DRAFT">Draft (Pending Approval)</option>
                    <option value="APPROVED">Approved (Post Immediately)</option>
                  </CustomSelect>
                  {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
                </div>
                
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Remarks</label>
                  <textarea 
                    name="remarks"
                    className="w-full p-2 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-900 dark:text-zinc-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors placeholder:text-zinc-400 dark:placeholder:text-zinc-500 resize-none"
                    value={formData.remarks}
                    onChange={handleChange}
                    placeholder="Optional remarks..."
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Line Details */}
            <div>
              <h3 className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider mb-3 border-b border-zinc-200 dark:border-border-dark pb-2">Adjustment Line</h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Product <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="productId"
                    value={formData.productId}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                    required
                    disabled={!!stock || isLoadingProducts}
                    searchable={true}
                  >
                    {stock && <option value={formData.productId}>{stock.productName || formData.productId}</option>}
                    <option value="" disabled>Select Product</option>
                    {products?.map(p => (
                      <option key={p.id} value={p.id}>{p.productName} {p.sku ? `(${p.sku})` : ''}</option>
                    ))}
                  </CustomSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Batch / Lot (Optional)</label>
                  {stock ? (
                    <input
                      type="text"
                      readOnly
                      className="w-full h-9 px-3 bg-zinc-50 dark:bg-hover-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-700 dark:text-zinc-300 outline-none"
                      value={selectedBatchDisplay || 'No Batch'}
                    />
                  ) : (
                    <CustomSelect
                      name="batchId"
                      value={formData.batchId}
                      onChange={handleChange}
                      className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                      disabled={!formData.productId}
                    >
                      <option value="">No Batch</option>
                      {productBatches?.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.batchNumber}{b.batchName ? ` (${b.batchName})` : ''}{b.expiryDate ? ` · Exp ${b.expiryDate}` : ''}
                        </option>
                      ))}
                    </CustomSelect>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Serial {isSerialTracked ? '(1 per unit)' : '(Optional)'}
                  </label>
                  {stock ? (
                    <input
                      type="text"
                      readOnly
                      className="w-full h-9 px-3 bg-zinc-50 dark:bg-hover-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-700 dark:text-zinc-300 outline-none"
                      value={selectedSerialDisplay || 'No Serial'}
                    />
                  ) : (
                    <CustomSelect
                      name="serialId"
                      value={formData.serialId}
                      onChange={handleChange}
                      className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                      disabled={!formData.productId}
                    >
                      <option value="">No Serial</option>
                      {productSerials?.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.serialNumber}{s.status ? ` (${s.status})` : ''}
                        </option>
                      ))}
                    </CustomSelect>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Adjustment Type <span className="text-rose-500">*</span></label>
                  <CustomSelect
                    name="adjustmentType"
                    value={formData.adjustmentType}
                    onChange={handleChange}
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs transition-colors hover:border-zinc-400"
                    required
                  >
                    <option value="ADJUSTMENT_IN">Adjustment In (+)</option>
                    <option value="ADJUSTMENT_OUT">Adjustment Out (-)</option>
                  </CustomSelect>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Quantity <span className="text-rose-500">*</span></label>
                  <input 
                    type="number" 
                    name="quantity"
                    min="1"
                    step="0.01"
                    className="w-full h-9 px-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-900 dark:text-zinc-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors"
                    value={formData.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Unit Cost <span className="text-rose-500">*</span></label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 text-xs">₹</span>
                    <input 
                      type="number" 
                      name="unitCost"
                      min="0"
                      step="0.01"
                      className="w-full h-9 pl-7 pr-3 bg-white dark:bg-surface-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs text-zinc-900 dark:text-zinc-100 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-colors"
                      value={formData.unitCost}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Total Value</label>
                  <div className="w-full h-9 px-3 bg-zinc-50 dark:bg-hover-dark border border-zinc-300 dark:border-border-dark rounded-md text-xs font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <Calculator size={14} className="text-zinc-500 dark:text-zinc-400" />
                    <span>₹{adjustmentValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>

              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-border-dark shrink-0 flex items-center justify-end gap-3 bg-white dark:bg-card-dark rounded-b-xl">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-5 py-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-hover-dark rounded-md transition-colors"
            disabled={createMutation.isLoading}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            form="adjustment-form" 
            className="px-6 py-2.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-primary dark:hover:bg-primary-600 rounded-md transition-colors shadow-sm flex items-center justify-center min-w-[112px]"
            disabled={createMutation.isLoading}
          >
            {createMutation.isLoading ? 'Creating...' : 'Create Adjustment'}
          </button>
        </div>

      </div>
    </div>
  );
}
