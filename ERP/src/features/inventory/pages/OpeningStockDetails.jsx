import SerialPicker from '../components/SerialPicker';
import { requiresSerial } from '../stockEntry.js';
import { useSelector } from 'react-redux';
import { businessDate, selectBusinessZone } from '../../../utils/businessDate';
import React, { useState, useEffect, useMemo } from 'react';
import ExpandedRowDetails from '../components/ExpandedRowDetails';
import { 
  ArrowLeft, Save, Plus, Trash2, PackageOpen, Info, AlertCircle 
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { 
  useOpeningStockDetail, 
  useOpeningStockCreate, 
  useWarehouseList,
  useProductList
} from '../../../api/inventory';
import { useWarehouseLocationList } from '../../../api/inventory/hooks/useWarehouseLocation';
import useUrlFilters from '../../../hooks/useUrlFilters';
import WorkflowActionButtons from '../../workflows/components/WorkflowActionButtons';

export default function OpeningStockDetails() {
  const zone = useSelector(selectBusinessZone);
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { prefix } = useUrlFilters();
  
  const isNew = id === 'new';

  const { openingStock, isLoading: isFetching } = useOpeningStockDetail(isNew ? null : id);
  const createMutation = useOpeningStockCreate();

  const [formData, setFormData] = useState({
    openingStockNo: '',
    openingDate: businessDate(zone),
    warehouseId: '',
    status: 'DRAFT',
    remarks: '',
    lines: []
  });

  const { warehouses } = useWarehouseList({ status: 'ACTIVE' }, { size: 100 });
  const { products } = useProductList({ status: 'ACTIVE' }, { size: 200 });
  const { locations } = useWarehouseLocationList(
    { warehouseId: formData.warehouseId }, 
    { size: 200 }, 
    { skip: !formData.warehouseId }
  );

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (openingStock && !isNew) {
      setFormData({
        openingStockNo: openingStock.openingStockNo || '',
        openingDate: openingStock.openingDate ? openingStock.openingDate.split('T')[0] : '',
        warehouseId: openingStock.warehouseId || '',
        status: openingStock.status || 'DRAFT',
        remarks: openingStock.remarks || '',
        lines: openingStock.lines || []
      });
    }
  }, [openingStock, isNew]);

  // Default warehouse if only one or first available
  useEffect(() => {
    if (isNew && !formData.warehouseId && warehouses?.length > 0) {
      setFormData(prev => ({ ...prev, warehouseId: warehouses[0].id }));
    }
  }, [warehouses, isNew, formData.warehouseId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      if (name === 'warehouseId') {
        // Reset location on lines if warehouse changes
        updated.lines = prev.lines.map(line => ({ ...line, warehouseLocationId: '' }));
      }
      return updated;
    });
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validLocations = useMemo(() => {
    return (locations || []).filter(l => !formData.warehouseId || l.warehouseId === formData.warehouseId);
  }, [locations, formData.warehouseId]);

  const handleAddLine = () => {
    const defaultLocId = validLocations?.length > 0 ? validLocations[0].id : '';
    setFormData(prev => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: Date.now().toString(), // Temporary client-side ID
          productId: '',
          warehouseLocationId: defaultLocId,
          batchId: null,
          serialId: null,
          quantity: 1,
          unitCost: 0,
          totalValue: 0,
          uomId: ''
        }
      ]
    }));
  };

  const handleRemoveLine = (index) => {
    setFormData(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index)
    }));
  };

  const handleLineChange = (index, field, value) => {
    setFormData(prev => {
      const newLines = [...prev.lines];
      
      if (field === 'productId') {
        const prod = products?.find(p => p.id === value);
        const qty = newLines[index].quantity || 1;
        const cost = prod?.standardCost || 0;
        newLines[index] = {
          ...newLines[index],
          productId: value,
          serialId: null,
          batchId: null,
          uomId: prod?.baseUomId || '',
          unitCost: cost,
          quantity: qty,
          totalValue: qty * cost
        };
      } else if (['quantity', 'unitCost', 'totalValue'].includes(field)) {
        newLines[index][field] = Number(value);
        if (field === 'quantity' || field === 'unitCost') {
          const qty = field === 'quantity' ? Number(value) : newLines[index].quantity;
          const cost = field === 'unitCost' ? Number(value) : newLines[index].unitCost;
          newLines[index].totalValue = qty * cost;
        }
      } else {
        newLines[index][field] = value;
      }

      return { ...prev, lines: newLines };
    });
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.openingStockNo?.trim()) newErrors.openingStockNo = 'Document No is required';
    if (!formData.warehouseId?.trim()) newErrors.warehouseId = 'Warehouse is required';
    if (!formData.openingDate) newErrors.openingDate = 'Date is required';
    
    if (formData.lines.length === 0) {
      newErrors.lines = 'At least one line item is required.';
    } else {
      formData.lines.forEach((line, idx) => {
        const selected = products.find(row => row.id === line.productId);
        if (line.productId && !selected?.trackingType) {
          newErrors.serial = 'Product tracking details unavailable. Select a verified product.';
        }
        if (line.serialId && formData.lines.some((other, j) => j !== idx && other.serialId === line.serialId)) {
          newErrors.serial = 'Choose a different serial for each unit.';
        }
        if (requiresSerial(selected?.trackingType) && (!line.serialId || Number(line.quantity) !== 1)) {
          newErrors.serial = 'Select one serial per unit for tracked products.';
        }
        if (!line.productId) newErrors[`line_${idx}_productId`] = 'Product is required';
        if (!line.warehouseLocationId) newErrors[`line_${idx}_locationId`] = 'Location is required';
        if (Number(line.quantity) <= 0) newErrors[`line_${idx}_quantity`] = 'Must be > 0';
      });
    }

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      dispatch(addAlert({ type: 'error', message: 'Please fix the errors before submitting.' }));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const payload = {
        openingStockNo: formData.openingStockNo,
        openingDate: formData.openingDate,
        warehouseId: formData.warehouseId,
        status: formData.status || 'DRAFT',
        remarks: formData.remarks || '',
        lines: formData.lines.map(line => ({
          productId: line.productId,
          warehouseLocationId: line.warehouseLocationId,
          uomId: line.uomId,
          quantity: Number(line.quantity),
          unitCost: Number(line.unitCost),
          totalValue: Number(line.totalValue || (Number(line.quantity) * Number(line.unitCost))),
          batchId: line.batchId || null,
          serialId: line.serialId || null
        }))
      };

      if (isNew) {
        await createMutation.mutateAsync(payload);
        dispatch(addAlert({ type: 'success', message: 'Opening Stock created successfully' }));
        navigate(`${prefix}inventory/opening-stocks`);
      }
    } catch (error) {
      const backendData = error?.response?.data?.data;
      let errMsg = error?.response?.data?.message || 'Operation failed';
      if (backendData && typeof backendData === 'object') {
        const details = Object.values(backendData).filter(Boolean).join(', ');
        if (details) errMsg = details;
      }
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const isLoading = createMutation.isLoading || (isFetching && !isNew);

  return (
    <div className="animate-fade-in pb-0 w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-full transition-colors active:scale-95"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight flex items-center gap-3">
              <PackageOpen size={24} className="text-blue-600" />
              {isNew ? 'New Opening Stock' : `Opening Stock: ${formData.openingStockNo}`}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Initialize physical inventory balances for a warehouse.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isNew && id && (
            <WorkflowActionButtons
              module="INVENTORY"
              documentType="OPENING_STOCK"
              documentId={id}
              documentStatus={formData.status}
              onActionComplete={() => {
                navigate(0);
              }}
            />
          )}
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 text-xs font-semibold text-zinc-600 bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading || !isNew}
            className="px-4 py-2 text-xs font-semibold text-white bg-zinc-900 border border-transparent rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {isNew ? 'Create Document' : 'Read only'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
        {/* Left Column: Header Information */}
        <div className="lg:col-span-1 space-y-0">
          <div className="card p-3 space-y-0">
            <h2 className="text-base font-bold text-zinc-900 border-b border-zinc-100 dark:border-[#2A2F3D] pb-3 mb-4">Document Details</h2>
            
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Document Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="openingStockNo"
                value={formData.openingStockNo}
                onChange={handleChange}
                placeholder="e.g. OS-2026-001"
                className={`w-full h-9 px-3 rounded-md border text-xs outline-none transition-colors focus:ring-2 focus:ring-primary/20 ${
                  errors.openingStockNo ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.openingStockNo && <p className="text-[10px] text-rose-500 mt-1 font-medium">{errors.openingStockNo}</p>}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Warehouse <span className="text-rose-500">*</span>
              </label>
              <select
                name="warehouseId"
                value={formData.warehouseId}
                onChange={handleChange}
                className={`w-full h-9 px-3 rounded-md border text-xs outline-none transition-colors focus:ring-2 focus:ring-primary/20 ${
                  errors.warehouseId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              >
                <option value="">Select Warehouse</option>
                {warehouses?.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.warehouseName || w.name} ({w.warehouseCode || w.code || 'WH'})
                  </option>
                ))}
              </select>
              {errors.warehouseId && <p className="text-[10px] text-rose-500 mt-1 font-medium">{errors.warehouseId}</p>}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Opening Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                name="openingDate"
                value={formData.openingDate}
                onChange={handleChange}
                className={`w-full h-9 px-3 rounded-md border text-xs outline-none transition-colors focus:ring-2 focus:ring-primary/20 ${
                  errors.openingDate ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full h-9 px-3 rounded-md border border-zinc-200 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="APPROVED">Approved</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Remarks</label>
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                rows={3}
                placeholder="Add any notes here..."
                className="w-full p-3 rounded-md border border-zinc-200 text-xs outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>
          </div>

          <div className="bg-amber-50 rounded-none p-4 border border-amber-100 flex gap-3 text-amber-800">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold">Important Note</p>
              <p>Once an opening stock document is <b>APPROVED</b>, it will automatically generate corresponding stock ledger entries. This action cannot be reversed without administrative privileges.</p>
            </div>
          </div>
        </div>

        {/* Right Column: Line Items Grid */}
        <div className="lg:col-span-2">
          <div className="card h-full flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 bg-zinc-50/50">
              <h2 className="text-base font-bold text-zinc-900">Line Items</h2>
              <button
                type="button"
                onClick={handleAddLine}
                className="h-8 px-3 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:border-blue-300 rounded-md transition-colors flex items-center gap-1.5"
              >
                <Plus size={14} strokeWidth={2.5} />
                Add Item
              </button>
            </div>

            {errors.lines && (
              <div className="p-3 mx-4 mt-4 bg-rose-50 text-rose-700 border border-rose-100 rounded-none text-xs font-semibold flex items-center gap-2">
                <AlertCircle size={14} /> {errors.lines}
              </div>
            )}

            <div className="flex-1 overflow-x-auto p-0">
              {formData.lines.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed border-zinc-200 rounded-none bg-zinc-50">
                  <PackageOpen size={32} className="text-zinc-300 mb-3" />
                  <p className="text-sm font-semibold text-zinc-700">No items added</p>
                  <p className="text-xs text-zinc-500 mt-1 max-w-[160px]">Click 'Add Item' to start building this opening stock document.</p>
                </div>
              ) : (
                <div className="erp-table-container">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 text-[10px] uppercase tracking-wider text-zinc-500 font-bold bg-zinc-50/50">
                    <th className="px-3 py-2 w-10 text-center">#</th>
                      <th className="px-3 py-2 min-w-[150px]">Product *</th>
                      <th className="px-3 py-2 min-w-[130px]">Location *</th>
                      <th className="px-3 py-2 w-24">Qty *</th>
                      <th className="px-3 py-2 w-28">Unit Cost</th>
                      <th className="px-3 py-2 w-28">Total Value</th>
                      <th className="px-3 py-2 w-12 text-center"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {errors.serial && <tr><td colSpan={7} role="alert">{errors.serial}</td></tr>}
                    {formData.lines.map((line, index) => (
                    <tr key={index} className="border-b border-zinc-100 dark:border-[#2A2F3D] hover:bg-zinc-50/30 transition-colors group">
                      <td className="px-3 py-2 text-center text-xs font-medium text-zinc-400">
                          {index + 1}
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={line.productId}
                            onChange={(e) => handleLineChange(index, 'productId', e.target.value)}
                            className={`w-full h-8 px-2 rounded border text-xs outline-none focus:border-primary ${
                              errors[`line_${index}_productId`] ? 'border-rose-300 bg-rose-50' : 'border-zinc-200 dark:border-border-dark bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            <option value="">Select Product</option>
                            {products?.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.productName} ({p.sku || 'No SKU'})
                              </option>
                            ))}
                          </select>
                          {isNew && requiresSerial(products.find(row => row.id === line.productId)?.trackingType) &&
                            <SerialPicker key={line.productId} entry={line}
                              onSelect={id => handleLineChange(index, 'serialId', id)} />}
                          {!isNew && line.serialId && <small>{line.serialId}</small>}
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={line.warehouseLocationId}
                            onChange={(e) => handleLineChange(index, 'warehouseLocationId', e.target.value)}
                            className={`w-full h-8 px-2 rounded border text-xs outline-none focus:border-primary ${
                              errors[`line_${index}_locationId`] ? 'border-rose-300 bg-rose-50' : 'border-zinc-200 dark:border-border-dark bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            <option value="">Select Location</option>
                            {validLocations?.map(l => (
                              <option key={l.id} value={l.id}>
                                {l.locationName || l.locationCode} ({l.locationType || 'ZONE'})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            value={line.quantity}
                            onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                            className={`w-full h-8 px-2 rounded border text-xs outline-none focus:border-primary ${
                              errors[`line_${index}_quantity`] ? 'border-rose-300 bg-rose-50' : 'border-zinc-200 dark:border-border-dark bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100'
                            }`}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={line.unitCost}
                            onChange={(e) => handleLineChange(index, 'unitCost', e.target.value)}
                            className="w-full h-8 px-2 rounded border border-zinc-200 dark:border-border-dark bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 text-xs outline-none focus:border-primary"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            readOnly
                            value={line.totalValue}
                            className="w-full h-8 px-2 rounded border border-transparent bg-zinc-50 text-zinc-900 font-semibold text-xs outline-none cursor-not-allowed"
                            tabIndex={-1}
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(index)}
                            className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title="Remove Line"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                  ))}
                </tbody>
                </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
