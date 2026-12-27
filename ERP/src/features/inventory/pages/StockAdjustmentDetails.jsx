import { useSelector } from 'react-redux';
import { businessDate, selectBusinessZone } from '../../../utils/businessDate';
import React, { useState, useEffect } from 'react';
import ExpandedRowDetails from '../components/ExpandedRowDetails';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  RefreshCw, Save, ArrowLeft, Plus, Trash2, Calendar, FileText, LayoutList
} from 'lucide-react';
import { 
  useStockAdjustmentDetail, 
  useStockAdjustmentCreate,
  useWarehouseDetail,
  useWarehouseLocationDetail,
} from '../../../api/inventory';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import WorkflowActionButtons from '../../workflows/components/WorkflowActionButtons';
import CustomSelect from '../../../components/common/CustomSelect';

export default function StockAdjustmentDetails() {
  const zone = useSelector(selectBusinessZone);
  const { id } = useParams();
  const navigate = useNavigate();  const dispatch = useAppDispatch();
  const isNew = !id || id === 'new';

  const { stockAdjustment, isLoading: isFetching } = useStockAdjustmentDetail(isNew ? null : id);
  const { warehouse: warehouseDetail } = useWarehouseDetail(!isNew ? stockAdjustment?.warehouseId : null);
  const { location: locationDetail } = useWarehouseLocationDetail(!isNew ? stockAdjustment?.locationId : null);
  const createMutation = useStockAdjustmentCreate();

  const [header, setHeader] = useState({
    adjustmentNo: '',
    adjustmentDate: businessDate(zone),
    warehouseId: '',
    locationId: '',
    reason: '',
    remarks: '',
    status: 'DRAFT'
  });

  const [lines, setLines] = useState([]);

  useEffect(() => {
    if (stockAdjustment && !isNew) {
      setHeader({
        adjustmentNo: stockAdjustment.adjustmentNo || '',
        adjustmentDate: stockAdjustment.adjustmentDate ? new Date(stockAdjustment.adjustmentDate).toISOString().split('T')[0] : '',
        warehouseId: stockAdjustment.warehouseId || '',
        locationId: stockAdjustment.locationId || '',
        reason: stockAdjustment.reason || '',
        remarks: stockAdjustment.remarks || '',
        status: stockAdjustment.status || 'Status unavailable'
      });
      setLines(stockAdjustment.lines || []);
    }
  }, [stockAdjustment, isNew]);

  const handleHeaderChange = (e) => {
    const { name, value } = e.target;
    setHeader(prev => ({ ...prev, [name]: value }));
  };

  const addLine = () => {
    setLines(prev => [
      ...prev, 
      { 
        id: `temp-${Date.now()}`,
        productId: '', 
        batchId: '', 
        serialId: '', 
        adjustmentType: 'INCREASE', 
        quantity: 1, 
        unitCost: 0, 
        adjustmentValue: 0 
      }
    ]);
  };

  const removeLine = (index) => {
    setLines(prev => prev.filter((_, i) => i !== index));
  };

  const handleLineChange = (index, field, value) => {
    setLines(prev => {
      const newLines = [...prev];
      newLines[index] = { ...newLines[index], [field]: value };
      
      // Auto calc adjustment value
      if (field === 'quantity' || field === 'unitCost') {
        const qty = Number(newLines[index].quantity) || 0;
        const cost = Number(newLines[index].unitCost) || 0;
        newLines[index].adjustmentValue = qty * cost;
      }
      
      return newLines;
    });
  };

  const handleSave = async () => {
    if (!header.adjustmentNo || !header.warehouseId) {
      dispatch(addAlert({ type: 'error', message: 'Adjustment No and Warehouse ID are required' }));
      return;
    }
    if (lines.length === 0) {
      dispatch(addAlert({ type: 'error', message: 'At least one line item is required' }));
      return;
    }

    const payload = {
      ...header,
      lines: lines.map((l, index) => ({
        stockAdjustmentId: isNew ? undefined : id,
        productId: l.productId,
        batchId: l.batchId,
        serialId: l.serialId,
        adjustmentType: l.adjustmentType,
        quantity: Number(l.quantity) || 0,
        unitCost: Number(l.unitCost) || 0,
        adjustmentValue: Number(l.adjustmentValue) || 0
      }))
    };

    try {
      if (isNew) {
        await createMutation.mutateAsync(payload);
        dispatch(addAlert({ type: 'success', message: 'Stock Adjustment created successfully' }));
      }
      navigate('../stock-adjustments');
    } catch (error) {
      dispatch(addAlert({ type: 'error', message: error.response?.data?.message || 'Failed to save' }));
    }
  };

  if (isFetching) {
    return <div className="p-8 text-center text-zinc-500">Loading document...</div>;
  }

  if (!isNew && !stockAdjustment) {
    return <p role="alert">Adjustment details and approval status unavailable.</p>;
  }

  const isSaving = createMutation.isLoading;

  const isFinalizedStatus = ['APPROVED', 'POSTED', 'COMPLETED', 'CANCELLED', 'REJECTED'].includes(String(header.status || '').toUpperCase());
  const warehouseDisplay = stockAdjustment?.warehouseName || warehouseDetail?.warehouseName || header.warehouseId;
  const locationDisplay = stockAdjustment?.locationName || locationDetail?.locationName || header.locationId;

  return (
    <div className="animate-fade-in min-h-full bg-[var(--color-surface)] flex flex-col">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('../stock-adjustments')}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-surface-2)] transition-colors"
          >
            <ArrowLeft size={16} className="text-zinc-600" />
          </button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight">
              {isNew ? 'New Stock Adjustment' : `Adjustment ${header.adjustmentNo}`}
            </h1>
            {!isNew && (
              <span className={`px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded border ${
                String(header.status).toUpperCase() === 'APPROVED' || String(header.status).toUpperCase() === 'POSTED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-[#34C38F] dark:border-emerald-500/30'
                  : 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-[#1D212C] dark:text-[#A0A6B5] dark:border-[#2A2F3D]'
              }`}>
                {header.status}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {!isNew && id && !isFinalizedStatus && (
            <WorkflowActionButtons
              module="INVENTORY"
              documentType="STOCK_ADJUSTMENT"
              documentId={id}
              documentStatus={header.status}
              onActionComplete={() => {
                navigate(0);
              }}
            />
          )}
          {isNew ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="btn-primary flex items-center gap-2"
            >
              {isSaving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
              {isSaving ? 'Saving...' : 'Save Document'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] text-xs font-semibold text-[var(--color-text-muted)]">
              <Save size={14} /> Read only
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col xl:flex-row min-h-0">
        
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 xl:border-r border-[var(--color-border)]">
          
          {/* Header Card */}
          <div className="p-6 border-b border-[var(--color-border)]">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE] mb-4 flex items-center gap-2">
              <FileText size={15} className="text-zinc-400" /> General Information
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Adjustment Number *</label>
                <input
                  type="text"
                  name="adjustmentNo"
                  value={header.adjustmentNo}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Adjustment Date</label>
                <input
                  type="date"
                  name="adjustmentDate"
                  value={header.adjustmentDate}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Warehouse *</label>
                <input
                  type="text"
                  name="warehouseId"
                  value={isNew ? header.warehouseId : warehouseDisplay}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Location</label>
                <input
                  type="text"
                  name="locationId"
                  value={isNew ? header.locationId : locationDisplay}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  className="w-full h-9 px-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Reason</label>
                <CustomSelect
                  name="reason"
                  value={header.reason}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  placeholder="Select Reason..."
                  options={[
                    { value: '', label: 'Select Reason...' },
                    { value: 'DAMAGED', label: 'Damaged Goods' },
                    { value: 'SHRINKAGE', label: 'Shrinkage / Theft' },
                    { value: 'COUNT_ERROR', label: 'Cycle Count Correction' },
                    { value: 'EXPIRY', label: 'Expired Stock' },
                    { value: 'OTHER', label: 'Other' },
                  ]}
                  size="md"
                  className="w-full"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Remarks</label>
                <textarea
                  name="remarks"
                  value={header.remarks}
                  onChange={handleHeaderChange}
                  disabled={!isNew}
                  rows={2}
                  className="w-full p-3 rounded-md border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                />
              </div>

            </div>
          </div>

          {/* Lines Card */}
          <div className="flex-1 flex flex-col overflow-hidden">
             <div className="px-6 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/50 flex justify-between items-center">
               <h2 className="text-xs font-bold text-zinc-800 flex items-center gap-2">
                 <LayoutList size={16} className="text-zinc-400" /> Line Items
               </h2>
               <button 
                  type="button" 
                  onClick={addLine}
                  disabled={!isNew}
                  className="text-[11px] font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                 <Plus size={14}/> Add Line
               </button>
             </div>
             
             <div className="overflow-x-auto">
               <table className="erp-table">
                 <thead>
                   <tr>
                    <th className="w-16">S.No.</th>
                     <th className="w-[160px]">Product ID</th>
                     <th>Batch / Serial</th>
                     <th className="w-[112px]">Type</th>
                     <th className="w-[96px]">Qty</th>
                     <th className="w-[96px]">Unit Cost</th>
                     <th className="w-[96px]">Value</th>
                     <th className="w-10"></th>
                   </tr>
                 </thead>
                 <tbody>
                   {lines.length === 0 ? (
                     <tr>
                       <td colSpan={8} className="text-center py-8 text-zinc-500 text-sm">
                         {isNew ? 'No lines added yet. Click "Add Line" to begin.' : 'No line items were recorded for this adjustment document.'}
                       </td>
                     </tr>
                   ) : (
                     lines.map((line, idx) => (
                       <tr key={line.id || idx}>
                      <td className="text-zinc-500 font-medium text-center text-xs tabular-nums">{idx + 1}</td>
                         <td>
                           <input
                             type="text"
                             value={line.productId}
                             onChange={(e) => handleLineChange(idx, 'productId', e.target.value)}
                             disabled={!isNew}
                             className="w-full h-8 px-2 rounded border border-zinc-200 text-xs outline-none focus:border-primary"
                             placeholder="Product ID..."
                           />
                         </td>
                         <td>
                           <div className="flex gap-2">
                             <input
                               type="text"
                               value={line.batchId}
                               onChange={(e) => handleLineChange(idx, 'batchId', e.target.value)}
                               disabled={!isNew}
                               className="w-1/2 h-8 px-2 rounded border border-zinc-200 text-xs outline-none focus:border-primary"
                               placeholder="Batch ID..."
                             />
                             <input
                               type="text"
                               value={line.serialId}
                               onChange={(e) => handleLineChange(idx, 'serialId', e.target.value)}
                               disabled={!isNew}
                               className="w-1/2 h-8 px-2 rounded border border-zinc-200 text-xs outline-none focus:border-primary"
                               placeholder="Serial ID..."
                             />
                           </div>
                         </td>
                         <td>
                           <CustomSelect
                             value={line.adjustmentType}
                             onChange={(e) => handleLineChange(idx, 'adjustmentType', e?.target?.value ?? e)}
                             disabled={!isNew}
                             options={[
                               { value: 'INCREASE', label: 'Increase (+)' },
                               { value: 'DECREASE', label: 'Decrease (-)' },
                             ]}
                             size="sm"
                             className="w-full"
                           />
                         </td>
                         <td>
                           <input
                             type="number"
                             value={line.quantity}
                             onChange={(e) => handleLineChange(idx, 'quantity', e.target.value)}
                             disabled={!isNew}
                             className="w-full h-8 px-2 rounded border border-zinc-200 text-xs outline-none focus:border-primary text-right"
                           />
                         </td>
                         <td>
                           <input
                             type="number"
                             value={line.unitCost}
                             onChange={(e) => handleLineChange(idx, 'unitCost', e.target.value)}
                             disabled={!isNew}
                             className="w-full h-8 px-2 rounded border border-zinc-200 text-xs outline-none focus:border-primary text-right"
                           />
                         </td>
                         <td className="text-right font-mono text-xs font-bold text-zinc-700 bg-zinc-50 rounded">
                           {line.adjustmentValue?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                         </td>
                         <td className="text-center">
                           <button 
                             type="button"
                             onClick={() => removeLine(idx)}
                             disabled={!isNew}
                             className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors disabled:opacity-50"
                           >
                             <Trash2 size={14}/>
                           </button>
                         </td>
                       </tr>
                     ))
                   )}
                 </tbody>
                 {lines.length > 0 && (
                   <tfoot className="bg-zinc-50/80 border-t border-zinc-200 font-bold text-xs text-zinc-800">
                     <tr>
                       <td colSpan={6} className="text-right py-3 pr-4">Total Adjustment Value:</td>
                       <td className="text-right py-3 pr-4 font-mono">
                         {lines.reduce((sum, l) => sum + (Number(l.adjustmentValue) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                       </td>
                       <td></td>
                     </tr>
                   </tfoot>
                 )}
               </table>
             </div>
          </div>
        </div>

        {/* Sidebar Status / Config */}
        <div className="xl:w-80 shrink-0 p-6 border-t xl:border-t-0 border-[var(--color-border)]">
          <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-3">Document Status</h3>
          <span role="status" className={`inline-flex items-center px-2.5 py-1 text-xs font-bold uppercase tracking-wider rounded border ${
            String(header.status).toUpperCase() === 'APPROVED' || String(header.status).toUpperCase() === 'POSTED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-[#34C38F] dark:border-emerald-500/30'
              : 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-[#1D212C] dark:text-[#A0A6B5] dark:border-[#2A2F3D]'
          }`}>
            {header.status}
          </span>
          <p className="text-xs text-[var(--color-text-muted)] mt-3 leading-relaxed">
            {isFinalizedStatus
              ? 'This adjustment is finalized and locked for editing.'
              : 'Use the workflow actions above to request or review approval.'}
          </p>
        </div>

      </div>
    </div>
  );
}
