import React, { useState, useEffect } from 'react';
import ExpandedRowDetails from '../components/ExpandedRowDetails';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, AlertCircle, Plus, Trash2, ArrowLeftRight, Check, ArrowLeft, RotateCcw } from 'lucide-react';
import { 
  useStockTransferDetail, 
  useStockTransferCreate, 
  useStockTransferReverse,
  useStockTransferLineList,
  useWarehouseList,
  useWarehouseLocationList,
  useUnitOfMeasureList,
  useProductList,
  useProductBatchList,
  useProductSerialList,
} from '../../../api/inventory';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { useRoutePath } from '../../../hooks/useRoutePath';
import PageHeader from '../../../components/common/PageHeader';
import RequirePermission from '../../../components/common/RequirePermission';
import WorkflowActionButtons from '../../workflows/components/WorkflowActionButtons';
import CustomSelect from '../../../components/common/CustomSelect';
import ComboBox from '../../../components/common/ComboBox';
import ProductCombobox from '../components/ProductCombobox';

export default function StockTransferDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { buildPath } = useRoutePath();
  const isNew = id === 'new';

  const { stockTransfer, isLoading: isFetching, refetch } = useStockTransferDetail(isNew ? null : id);
  const { stockTransferLines = [] } = useStockTransferLineList(
    !isNew && id ? { stockTransferId: id } : {},
    { page: 0, size: 500 },
    { enabled: !isNew && Boolean(id) }
  );
  const createMutation = useStockTransferCreate();
  const reverseMutation = useStockTransferReverse();
  const { warehouses = [] } = useWarehouseList({}, { page: 0, size: 500 });
  const { locations: allLocations = [] } = useWarehouseLocationList({}, { page: 0, size: 1000 });
  const { unitOfMeasures = [] } = useUnitOfMeasureList({}, { page: 0, size: 500 });
  const { products: allProducts = [] } = useProductList({}, { page: 0, size: 1000 });
  const { productBatches: allBatches = [] } = useProductBatchList({}, { page: 0, size: 1000 });
  const { productSerials: allSerials = [] } = useProductSerialList({}, { page: 0, size: 1000 });

  const [header, setHeader] = useState(() => {
    const year = new Date().getFullYear();
    const seq = String(Date.now()).slice(-4);
    return {
      transferNo: isNew ? `ST-${year}-${seq}` : '',
      transferDate: new Date().toISOString().split('T')[0],
      sourceWarehouseId: '',
      destinationWarehouseId: '',
      status: 'DRAFT',
      remarks: ''
    };
  });

  const productById = React.useMemo(() => {
    const map = new Map();
    (allProducts || []).forEach((p) => {
      if (p?.id) map.set(String(p.id), p);
    });
    return map;
  }, [allProducts]);

  const sourceWarehouseOptions = React.useMemo(
    () => (warehouses || [])
      .filter((w) => !w.isDeleted && String(w.status || '').toUpperCase() !== 'INACTIVE')
      .filter((w) => !header.destinationWarehouseId || w.id !== header.destinationWarehouseId)
      .map((w) => ({
        value: w.id,
        label: w.warehouseName || w.name || String(w.id),
        subLabel: w.warehouseCode || w.code || 'WH',
      })),
    [warehouses, header.destinationWarehouseId]
  );

  const destWarehouseOptions = React.useMemo(
    () => (warehouses || [])
      .filter((w) => !w.isDeleted && String(w.status || '').toUpperCase() !== 'INACTIVE')
      .filter((w) => !header.sourceWarehouseId || w.id !== header.sourceWarehouseId)
      .map((w) => ({
        value: w.id,
        label: w.warehouseName || w.name || String(w.id),
        subLabel: w.warehouseCode || w.code || 'WH',
      })),
    [warehouses, header.sourceWarehouseId]
  );

  const uomOptions = React.useMemo(
    () => (unitOfMeasures || []).map((u) => ({
      value: u.id,
      label: u.name || u.code || String(u.id),
      subLabel: u.code || '',
    })),
    [unitOfMeasures]
  );

  const srcLocationOptions = React.useMemo(
    () => (allLocations || [])
      .filter((l) => l.isActive !== false && (!header.sourceWarehouseId || l.warehouseId === header.sourceWarehouseId))
      .map((l) => ({
        value: l.id,
        label: l.locationName || l.name || String(l.id),
        subLabel: l.locationCode || l.locationType || '',
      })),
    [allLocations, header.sourceWarehouseId]
  );

  const destLocationOptions = React.useMemo(
    () => (allLocations || [])
      .filter((l) => l.isActive !== false && (!header.destinationWarehouseId || l.warehouseId === header.destinationWarehouseId))
      .map((l) => ({
        value: l.id,
        label: l.locationName || l.name || String(l.id),
        subLabel: l.locationCode || l.locationType || '',
      })),
    [allLocations, header.destinationWarehouseId]
  );

  const [lines, setLines] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isNew && stockTransfer) {
      setHeader({
        transferNo: stockTransfer.transferNo || '',
        transferDate: stockTransfer.transferDate ? new Date(stockTransfer.transferDate).toISOString().split('T')[0] : '',
        sourceWarehouseId: stockTransfer.sourceWarehouseId || '',
        destinationWarehouseId: stockTransfer.destinationWarehouseId || '',
        status: stockTransfer.status || 'DRAFT',
        remarks: stockTransfer.remarks || ''
      });
      
      const sourceLines = Array.isArray(stockTransfer.lines) && stockTransfer.lines.length > 0
        ? stockTransfer.lines
        : (Array.isArray(stockTransferLines) ? stockTransferLines : []);
      const mappedLines = sourceLines.map((line, index) => ({
        _tempId: line.id || Math.random().toString(36).substr(2, 9),
        productId: line.productId || '',
        batchId: line.batchId || '',
        serialId: line.serialId || '',
        uomId: line.uomId || '',
        quantity: line.quantity ?? 0,
        unitCost: line.unitCost ?? 0,
        sourceLocationId: line.sourceLocationId || '',
        destinationLocationId: line.destinationLocationId || '',
      }));
      setLines(mappedLines);
    }
  }, [isNew, stockTransfer, stockTransferLines]);

  const handleHeaderChange = (e) => {
    const { name, value } = e.target;
    setHeader(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const handleLineChange = (index, field, value) => {
    const updatedLines = [...lines];
    let parsedValue = value;
    if (field === 'quantity' || field === 'unitCost') {
      parsedValue = value === '' ? '' : Number(value);
    }
    updatedLines[index][field] = parsedValue;
    setLines(updatedLines);
    if (errors[`line_${index}_field`]) {
      setErrors(prev => ({ ...prev, [`line_${index}_${field}`]: null }));
    }
  };

  const addLine = () => {
    setLines([...lines, {
      _tempId: Math.random().toString(36).substr(2, 9),
      productId: '',
      batchId: '',
      serialId: '',
      uomId: '',
      quantity: 0,
      unitCost: 0,
      sourceLocationId: '',
      destinationLocationId: ''
    }]);
  };

  const removeLine = (index) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const validate = () => {
    const newErrors = {};
    if (!header.transferNo.trim()) newErrors.transferNo = 'Transfer No is required';
    if (!header.sourceWarehouseId.trim()) newErrors.sourceWarehouseId = 'Source WH is required';
    if (!header.destinationWarehouseId.trim()) newErrors.destinationWarehouseId = 'Destination WH is required';
    
    if (header.sourceWarehouseId && header.destinationWarehouseId && header.sourceWarehouseId === header.destinationWarehouseId) {
       newErrors.destinationWarehouseId = 'Source and Destination cannot be the same';
    }

    if (lines.length === 0) {
      newErrors.lines = 'At least one line item is required';
    }

    lines.forEach((line, i) => {
      if (!line.productId) newErrors[`line_${i}_productId`] = 'Required';
      if (!line.uomId) newErrors[`line_${i}_uomId`] = 'Required';
      if (!line.sourceLocationId) newErrors[`line_${i}_sourceLocationId`] = 'Source location required';
      if (!line.destinationLocationId) newErrors[`line_${i}_destinationLocationId`] = 'Dest location required';
      if (Number(line.quantity) <= 0) newErrors[`line_${i}_quantity`] = 'Must be > 0';
      const prod = productById.get(String(line.productId));
      const tt = String(prod?.trackingType || 'NONE').toUpperCase();
      const needsBatch = tt === 'BATCH' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
      const needsSerial = tt === 'SERIAL' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
      if (needsBatch && !line.batchId) {
        newErrors[`line_${i}_batchId`] = 'Batch required';
      }
      if (needsSerial && !line.serialId) {
        newErrors[`line_${i}_serialId`] = 'Serial required';
      }
      if (needsSerial && Number(line.quantity) !== 1) {
        newErrors[`line_${i}_quantity`] = 'Must be 1 for serial';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      dispatch(addAlert({ type: 'error', message: 'Please fix validation errors before saving' }));
      return;
    }

    const toLocalDateTime = (d) => {
      if (!d) return null;
      return d.includes('T') ? d : `${d}T00:00:00`;
    };
    const cleanUuid = (val) => (val && String(val).trim() ? String(val).trim() : undefined);

    const payload = {
      transferNo: header.transferNo.trim(),
      transferDate: toLocalDateTime(header.transferDate),
      sourceWarehouseId: cleanUuid(header.sourceWarehouseId),
      destinationWarehouseId: cleanUuid(header.destinationWarehouseId),
      status: header.status || 'DRAFT',
      remarks: header.remarks?.trim() || undefined,
      lines: lines.map((l) => {
        const prod = productById.get(String(l.productId));
        const tt = String(prod?.trackingType || 'NONE').toUpperCase();
        const allowsBatch = tt === 'BATCH' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
        const allowsSerial = tt === 'SERIAL' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
        return {
          productId: cleanUuid(l.productId),
          uomId: cleanUuid(l.uomId),
          batchId: allowsBatch ? cleanUuid(l.batchId) : undefined,
          serialId: allowsSerial ? cleanUuid(l.serialId) : undefined,
          quantity: allowsSerial ? 1 : Number(l.quantity) || 0,
          unitCost: Number(l.unitCost) || 0,
          sourceLocationId: cleanUuid(l.sourceLocationId),
          destinationLocationId: cleanUuid(l.destinationLocationId),
        };
      }),
    };

    try {
      if (isNew) {
        const res = await createMutation.mutateAsync(payload);
        const createdId = res?.id || res?.data?.id;
        dispatch(addAlert({ type: 'success', message: 'Stock Transfer created successfully' }));
        if (createdId) {
          navigate(buildPath(`/inventory/stock-transfers/${createdId}`), { replace: true });
        } else {
          navigate(buildPath('/inventory/stock-transfers'));
        }
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Failed to save transfer';
      dispatch(addAlert({ type: 'error', message: msg }));
    }
  };

  const handleReverse = async () => {
    try {
      await reverseMutation.mutateAsync(id);
      dispatch(addAlert({ type: 'success', message: 'Transfer reversed successfully' }));
      refetch();
    } catch (error) {
      dispatch(addAlert({ type: 'error', message: error.response?.data?.message || 'Failed to reverse transfer' }));
    }
  };

  const isSaving = createMutation.isLoading;
  const isReadOnly = !isNew;

  if (isFetching && !isNew) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isNew) {
    const whNameById = (whId) =>
      (warehouses || []).find((w) => String(w.id) === String(whId))?.warehouseName ||
      (warehouses || []).find((w) => String(w.id) === String(whId))?.name ||
      whId ||
      '—';
    const locNameById = (locId) =>
      (allLocations || []).find((l) => String(l.id) === String(locId))?.locationName ||
      (allLocations || []).find((l) => String(l.id) === String(locId))?.name ||
      locId ||
      '—';
    const uomLabelById = (uId) => {
      const u = (unitOfMeasures || []).find((item) => String(item.id) === String(uId));
      return u?.code || u?.name || '';
    };
    const batchLabelById = (bId) => {
      const b = (allBatches || []).find((item) => String(item.id) === String(bId));
      return b?.batchNumber || b?.batchName || bId || '';
    };
    const serialLabelById = (sId) => {
      const s = (allSerials || []).find((item) => String(item.id) === String(sId));
      return s?.serialNumber || sId || '';
    };
    const totalQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
    const totalValue = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitCost) || 0), 0);
    const statusUpper = String(header.status || '').toUpperCase();
    const statusCls =
      statusUpper === 'RECEIVED' || statusUpper === 'APPROVED' || statusUpper === 'COMPLETED'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-[#34C38F] dark:border-emerald-500/30'
        : statusUpper === 'REVERSED' || statusUpper === 'REJECTED' || statusUpper === 'CANCELLED'
        ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-[#F0616D] dark:border-rose-500/30'
        : statusUpper === 'DISPATCHED'
        ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-[#4C8DFF] dark:border-blue-500/30'
        : 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-[#1D212C] dark:text-[#A0A6B5] dark:border-[#2A2F3D]';

    return (
      <div className="animate-fade-in min-h-full w-full flex flex-col bg-[var(--color-surface)]">
        {/* Details Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-6 py-4 border-b border-[var(--color-border)] gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(buildPath('/inventory/stock-transfers'))}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--color-border)] text-zinc-500 hover:text-zinc-900 hover:bg-[var(--color-surface-2)] transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="w-9 h-9 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
              <ArrowLeftRight size={18} className="text-[var(--color-primary)]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight font-mono">
                  {header.transferNo || 'Stock Transfer'}
                </h1>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${statusCls}`}>
                  {header.status}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                {whNameById(header.sourceWarehouseId)} → {whNameById(header.destinationWarehouseId)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {id && (
              <WorkflowActionButtons
                module="INVENTORY"
                documentType="STOCK_TRANSFER"
                documentId={id}
                documentStatus={header.status}
                onActionComplete={() => refetch?.()}
              />
            )}
            {statusUpper !== 'REVERSED' && statusUpper !== 'DRAFT' && (
              <RequirePermission module="INVENTORY" action="EDIT">
                <button
                  onClick={handleReverse}
                  disabled={reverseMutation.isLoading}
                  className="btn-secondary flex items-center gap-2 text-rose-600 hover:bg-rose-50 border-rose-200"
                >
                  {reverseMutation.isLoading ? (
                    <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-600 rounded-full animate-spin" />
                  ) : (
                    <RotateCcw size={15} />
                  )}
                  Reverse Transfer
                </button>
              </RequirePermission>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="px-5 py-3.5 border-r border-b md:border-b-0 border-[var(--color-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Source Warehouse</p>
            <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1 truncate" title={whNameById(header.sourceWarehouseId)}>
              {whNameById(header.sourceWarehouseId)}
            </p>
          </div>
          <div className="px-5 py-3.5 md:border-r border-b md:border-b-0 border-[var(--color-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Destination Warehouse</p>
            <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1 truncate" title={whNameById(header.destinationWarehouseId)}>
              {whNameById(header.destinationWarehouseId)}
            </p>
          </div>
          <div className="px-5 py-3.5 border-r border-[var(--color-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Items</p>
            <p className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] mt-1 tabular-nums">{lines.length}</p>
          </div>
          <div className="px-5 py-3.5 md:border-r border-[var(--color-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Quantity</p>
            <p className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] mt-1 tabular-nums">{totalQty.toLocaleString()}</p>
          </div>
          <div className="px-5 py-3.5 col-span-2 md:col-span-1 border-t md:border-t-0 border-[var(--color-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Value</p>
            <p className="text-sm font-bold text-emerald-600 dark:text-[#34C38F] mt-1 font-mono tabular-nums">
              ₹{totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="px-6 py-5 border-b border-[var(--color-border)]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE] mb-4">
            Transfer Details
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Transfer No</p>
              <p className="text-sm font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1">{header.transferNo || '—'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Transfer Date</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1">
                {header.transferDate ? new Date(header.transferDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Status</p>
              <span className={`inline-flex mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${statusCls}`}>
                {header.status}
              </span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Remarks</p>
              <p className="text-sm text-zinc-800 dark:text-[#E6E8EE] mt-1">{header.remarks || '—'}</p>
            </div>
          </div>
        </div>

        {/* Read-only Transfer Items Table */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-6 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/50 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-[#E6E8EE]">
              Transfer Items
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {lines.length} {lines.length === 1 ? 'Item' : 'Items'}
            </span>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--color-surface-2)]/60 border-b border-[var(--color-border)] text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                  <th className="py-3 px-5 w-10">#</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Batch / Serial</th>
                  <th className="py-3 px-4">Route (Location)</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4 text-right">Unit Cost</th>
                  <th className="py-3 px-5 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]/70">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-[var(--color-text-muted)]">
                      No line items were recorded for this transfer.
                    </td>
                  </tr>
                ) : (
                  lines.map((line, idx) => {
                    const prod = productById.get(String(line.productId));
                    const qty = Number(line.quantity) || 0;
                    const cost = Number(line.unitCost) || 0;
                    const lineTotal = qty * cost;
                    return (
                      <tr key={line._tempId || idx} className="hover:bg-[var(--color-surface-2)]/40">
                        <td className="py-3.5 px-5 text-zinc-400 font-mono">{idx + 1}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                            {prod?.productName || prod?.name || line.productId || '—'}
                          </div>
                          {prod?.sku && (
                            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">SKU: {prod.sku}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1">
                            {line.batchId && (
                              <span className="inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] border border-zinc-200/70 dark:border-[#2A2F3D]">
                                B: {batchLabelById(line.batchId)}
                              </span>
                            )}
                            {line.serialId && (
                              <span className="inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-[#4C8DFF] border border-blue-200/70 dark:border-blue-500/30">
                                S: {serialLabelById(line.serialId)}
                              </span>
                            )}
                            {!line.batchId && !line.serialId && <span className="text-zinc-400">—</span>}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-zinc-700 dark:text-[#A0A6B5]">
                          <span>{locNameById(line.sourceLocationId)}</span>
                          <span className="mx-1.5 text-zinc-400">→</span>
                          <span className="font-medium text-zinc-900 dark:text-[#E6E8EE]">{locNameById(line.destinationLocationId)}</span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE] tabular-nums whitespace-nowrap">
                          {qty.toLocaleString()} {uomLabelById(line.uomId)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-zinc-700 dark:text-[#A0A6B5] tabular-nums whitespace-nowrap">
                          ₹{cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-5 text-right font-mono font-bold text-zinc-900 dark:text-[#E6E8EE] tabular-nums whitespace-nowrap">
                          ₹{lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {lines.length > 0 && (
                <tfoot className="bg-[var(--color-surface-2)]/60 border-t border-[var(--color-border)] text-xs font-bold">
                  <tr>
                    <td colSpan={4} className="py-3 px-5 text-right text-[10px] uppercase tracking-wider text-zinc-500">
                      Grand Total ({lines.length} {lines.length === 1 ? 'line' : 'lines'})
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-900 dark:text-[#E6E8EE]">
                      {totalQty.toLocaleString()}
                    </td>
                    <td />
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34C38F]">
                      ₹{totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in min-h-full w-full flex flex-col bg-[var(--color-surface)]">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-6 py-4 border-b border-[var(--color-border)] gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--color-border)] text-zinc-500 hover:text-zinc-900 hover:bg-[var(--color-surface-2)] transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="w-9 h-9 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)] flex items-center justify-center">
            <ArrowLeftRight size={18} className="text-zinc-600" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-zinc-900 dark:text-[#E6E8EE] tracking-tight flex items-center gap-2.5">
              {isNew ? 'New Stock Transfer' : header.transferNo}
              {!isNew && (
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                  header.status === 'RECEIVED' ? 'bg-emerald-100 text-emerald-800' :
                  header.status === 'REVERSED' ? 'bg-rose-100 text-rose-800' :
                  header.status === 'DISPATCHED' ? 'bg-blue-100 text-blue-800' :
                  'bg-zinc-100 text-zinc-600'
                }`}>
                  {header.status}
                </span>
              )}
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">Transfer inventory across warehouses and locations.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(buildPath('/inventory/stock-transfers'))}
            className="btn-secondary flex items-center gap-1.5"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>
          {!isNew && id && (
            <WorkflowActionButtons
              module="INVENTORY"
              documentType="STOCK_TRANSFER"
              documentId={id}
              documentStatus={header.status}
              onActionComplete={() => {
                refetch?.();
              }}
            />
          )}
          {!isNew && header.status !== 'REVERSED' && header.status !== 'DRAFT' && (
            <RequirePermission module="INVENTORY" action="EDIT">
              <button
                onClick={handleReverse}
                disabled={reverseMutation.isLoading}
                className="btn-secondary flex items-center gap-2 text-rose-600 hover:bg-rose-50 border-rose-200"
              >
                {reverseMutation.isLoading ? <div className="w-4 h-4 border-2 border-rose-500/30 border-t-rose-600 rounded-full animate-spin" /> : <RotateCcw size={16} />}
                Reverse Transfer
              </button>
            </RequirePermission>
          )}

          {!isReadOnly && (
            <RequirePermission module="INVENTORY" action={isNew ? 'CREATE' : 'EDIT'}>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="btn-primary flex items-center gap-2 shadow-sm"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                {isNew ? 'Create Transfer' : 'Save Changes'}
              </button>
            </RequirePermission>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="space-y-0">
        
        {/* Header Form */}
        <div className="p-6 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <h2 className="text-xs font-bold text-zinc-800 dark:text-[#E6E8EE] mb-4 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-[var(--color-border)]">
            Transfer Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Transfer No <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="transferNo"
                value={header.transferNo}
                onChange={handleHeaderChange}
                disabled={!isNew}
                className={`w-full h-9 px-3 rounded-md border text-xs bg-zinc-50 transition-colors outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.transferNo ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.transferNo && <p className="text-xs text-rose-500 mt-1"><AlertCircle size={12} className="inline mr-1" />{errors.transferNo}</p>}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Transfer Date</label>
              <input
                type="date"
                name="transferDate"
                value={header.transferDate}
                onChange={handleHeaderChange}
                disabled={isReadOnly}
                className="w-full h-9 px-3 rounded-md border border-zinc-200 text-xs bg-zinc-50 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-70"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Status</label>
              <CustomSelect
                name="status"
                value={header.status}
                onChange={handleHeaderChange}
                disabled={isReadOnly}
                options={[
                  { value: 'DRAFT', label: 'Draft' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'DISPATCHED', label: 'Dispatched' },
                  { value: 'RECEIVED', label: 'Received' },
                  { value: 'REVERSED', label: 'Reversed' },
                ]}
                size="md"
                className="w-full"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Source Warehouse <span className="text-rose-500">*</span>
              </label>
              <ComboBox
                value={header.sourceWarehouseId}
                onChange={(val) => {
                  const whId = val || '';
                  handleHeaderChange({ target: { name: 'sourceWarehouseId', value: whId } });
                  const whLocs = (allLocations || []).filter((l) => l.warehouseId === whId);
                  if (whLocs.length === 1) {
                    setLines((prev) => prev.map((l) => ({ ...l, sourceLocationId: l.sourceLocationId || whLocs[0].id })));
                  }
                }}
                options={sourceWarehouseOptions}
                placeholder="Search source warehouse..."
                disabled={isReadOnly}
                error={Boolean(errors.sourceWarehouseId)}
                required
                inputClassName={`w-full h-9 pl-8 pr-8 rounded-md border text-xs bg-white dark:bg-surface-dark outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-70 ${
                  errors.sourceWarehouseId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.sourceWarehouseId && <p className="text-xs text-rose-500 mt-1"><AlertCircle size={12} className="inline mr-1" />{errors.sourceWarehouseId}</p>}
            </div>

            <div>
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">
                Destination Warehouse <span className="text-rose-500">*</span>
              </label>
              <ComboBox
                value={header.destinationWarehouseId}
                onChange={(val) => {
                  const whId = val || '';
                  handleHeaderChange({ target: { name: 'destinationWarehouseId', value: whId } });
                  const whLocs = (allLocations || []).filter((l) => l.warehouseId === whId);
                  if (whLocs.length === 1) {
                    setLines((prev) => prev.map((l) => ({ ...l, destinationLocationId: l.destinationLocationId || whLocs[0].id })));
                  }
                }}
                options={destWarehouseOptions}
                placeholder="Search destination warehouse..."
                disabled={isReadOnly}
                error={Boolean(errors.destinationWarehouseId)}
                required
                inputClassName={`w-full h-9 pl-8 pr-8 rounded-md border text-xs bg-white dark:bg-surface-dark outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-70 ${
                  errors.destinationWarehouseId ? 'border-rose-300 focus:border-rose-500' : 'border-zinc-200 focus:border-primary'
                }`}
              />
              {errors.destinationWarehouseId && <p className="text-xs text-rose-500 mt-1"><AlertCircle size={12} className="inline mr-1" />{errors.destinationWarehouseId}</p>}
            </div>

            <div className="lg:col-span-3">
              <label className="text-[11px] font-bold text-zinc-700 mb-1.5 block">Remarks</label>
              <input
                type="text"
                name="remarks"
                value={header.remarks}
                onChange={handleHeaderChange}
                disabled={isReadOnly}
                placeholder="Internal notes or reason for transfer..."
                className="w-full h-9 px-3 rounded-md border border-zinc-200 text-xs bg-zinc-50 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-70"
              />
            </div>
          </div>
        </div>

        {/* Lines Table */}
        <div className="flex-1 bg-[var(--color-surface)] overflow-hidden flex flex-col min-h-[320px]">
          <div className="px-6 py-3.5 border-b border-[var(--color-border)] flex justify-between items-center bg-[var(--color-surface-2)]/50">
            <h2 className="text-xs font-bold text-zinc-800 uppercase tracking-wider flex items-center gap-2">
              Transfer Items
            </h2>
            {!isReadOnly && (
              <button 
                onClick={addLine}
                className="h-8 px-3 text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary/20 rounded-md transition-colors flex items-center gap-1.5"
              >
                <Plus size={14} /> Add Line
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-x-auto">
            {errors.lines && (
              <div className="p-3 m-4 bg-rose-50 border border-rose-200 rounded-none text-sm text-rose-600 flex items-center gap-2">
                <AlertCircle size={16} /> {errors.lines}
              </div>
            )}
            <div className="erp-table-container">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase tracking-wider text-zinc-500">
                    <th className="font-bold py-3 px-4 w-12">#</th>
                  <th className="font-bold py-3 px-4 min-w-[200px]">Product *</th>
                  <th className="font-bold py-3 px-4 min-w-[150px]">Batch</th>
                  <th className="font-bold py-3 px-4 min-w-[160px]">Serial</th>
                  <th className="font-bold py-3 px-4 min-w-[140px]">UOM *</th>
                  <th className="font-bold py-3 px-4 text-right min-w-[100px] whitespace-nowrap">Quantity *</th>
                  <th className="font-bold py-3 px-4 text-right min-w-[100px] whitespace-nowrap">Unit Cost</th>
                  <th className="font-bold py-3 px-4 min-w-[160px] whitespace-nowrap">Source Location *</th>
                  <th className="font-bold py-3 px-4 min-w-[160px] whitespace-nowrap">Dest Location *</th>
                  {!isReadOnly && <th className="font-bold py-3 px-4 w-16 text-center">Act</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={isReadOnly ? 9 : 10} className="py-12 text-center text-sm text-zinc-500">
                      No lines added to this transfer.
                    </td>
                  </tr>
                ) : (
                  lines.map((line, index) => (
                    <tr key={line._tempId} className="group hover:bg-zinc-50/50 transition-colors">
                      <td className="py-2 px-4 text-[11px] font-medium text-zinc-400">
                        {index + 1}
                      </td>
                      <td className="py-2 px-4 min-w-[200px]">
                        <ProductCombobox
                          value={line.productId}
                          onChange={(val, prodObj) => {
                            const pid = val || '';
                            const prod = prodObj || productById.get(String(pid));
                            setLines((prev) =>
                              prev.map((item, i) => {
                                if (i !== index) return item;
                                const tt = String(prod?.trackingType || 'NONE').toUpperCase();
                                const allowsBatch = tt === 'BATCH' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
                                const allowsSerial = tt === 'SERIAL' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
                                return {
                                  ...item,
                                  productId: pid,
                                  batchId: allowsBatch
                                    ? (() => {
                                        const matching = (allBatches || []).filter(
                                          (b) => String(b.productId) === String(pid) && String(b.status || '').toUpperCase() === 'ACTIVE'
                                        );
                                        return matching.length === 1 ? matching[0].id : '';
                                      })()
                                    : '',
                                  serialId: allowsSerial
                                    ? (() => {
                                        const matching = (allSerials || []).filter(
                                          (s) => String(s.productId) === String(pid) && String(s.status || '').toUpperCase() === 'AVAILABLE'
                                        );
                                        return matching.length === 1 ? matching[0].id : '';
                                      })()
                                    : '',
                                  quantity: allowsSerial ? 1 : item.quantity,
                                  uomId: prod?.baseUomId || item.uomId || '',
                                  unitCost:
                                    prod?.standardCost !== undefined && prod?.standardCost !== null && prod?.standardCost !== ''
                                      ? prod.standardCost
                                      : item.unitCost,
                                  sourceLocationId:
                                    item.sourceLocationId ||
                                    (srcLocationOptions.length === 1 ? srcLocationOptions[0].value : ''),
                                  destinationLocationId:
                                    item.destinationLocationId ||
                                    (destLocationOptions.length === 1 ? destLocationOptions[0].value : ''),
                                };
                              })
                            );
                          }}
                          placeholder="Search product..."
                          disabled={isReadOnly}
                          error={Boolean(errors[`line_${index}_productId`])}
                        />
                      </td>
                      <td className="py-2 px-4 min-w-[150px]">
                        {(() => {
                          const prod = productById.get(String(line.productId));
                          const tt = String(prod?.trackingType || 'NONE').toUpperCase();
                          const allowsBatch = tt === 'BATCH' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
                          return (
                            <ComboBox
                              value={allowsBatch ? line.batchId : ''}
                              onChange={(val) => handleLineChange(index, 'batchId', val || '')}
                              options={(allBatches || [])
                                .filter((b) => String(b.status || '').toUpperCase() === 'ACTIVE' && (!line.productId || String(b.productId) === String(line.productId)))
                                .map((b) => ({
                                  value: b.id,
                                  label: b.batchNumber || b.batchName || String(b.id),
                                  subLabel: b.status || '',
                                }))}
                              placeholder={!allowsBatch ? 'N/A' : errors[`line_${index}_batchId`] ? 'Batch *' : 'Batch...'}
                              disabled={isReadOnly || !allowsBatch}
                              error={Boolean(errors[`line_${index}_batchId`])}
                              inputClassName={`w-full h-8 pl-7 pr-6 rounded border text-xs bg-white dark:bg-surface-dark outline-none focus:ring-1 focus:ring-primary disabled:opacity-60 disabled:bg-zinc-50 ${
                                errors[`line_${index}_batchId`] ? 'border-rose-400' : 'border-zinc-200 dark:border-border-dark'
                              }`}
                            />
                          );
                        })()}
                      </td>
                      <td className="py-2 px-4 min-w-[160px]">
                        {(() => {
                          const prod = productById.get(String(line.productId));
                          const tt = String(prod?.trackingType || 'NONE').toUpperCase();
                          const allowsSerial = tt === 'SERIAL' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
                          return (
                            <ComboBox
                              value={allowsSerial ? line.serialId : ''}
                              onChange={(val) => handleLineChange(index, 'serialId', val || '')}
                              options={(allSerials || [])
                                .filter(
                                  (s) =>
                                    String(s.status || '').toUpperCase() === 'AVAILABLE' &&
                                    (!line.productId || String(s.productId) === String(line.productId)) &&
                                    (!line.batchId || String(s.batchId) === String(line.batchId))
                                )
                                .map((s) => ({
                                  value: s.id,
                                  label: s.serialNumber || String(s.id),
                                  subLabel: s.status || '',
                                }))}
                              placeholder={!allowsSerial ? 'N/A' : errors[`line_${index}_serialId`] ? 'Serial *' : 'Serial...'}
                              disabled={isReadOnly || !allowsSerial}
                              error={Boolean(errors[`line_${index}_serialId`])}
                              inputClassName={`w-full h-8 pl-7 pr-6 rounded border text-xs bg-white dark:bg-surface-dark outline-none focus:ring-1 focus:ring-primary disabled:opacity-60 disabled:bg-zinc-50 ${
                                errors[`line_${index}_serialId`] ? 'border-rose-400' : 'border-zinc-200 dark:border-border-dark'
                              }`}
                            />
                          );
                        })()}
                      </td>
                      <td className="py-2 px-4 min-w-[140px]">
                        <ComboBox
                          value={line.uomId}
                          onChange={(val) => handleLineChange(index, 'uomId', val || '')}
                          options={uomOptions}
                          placeholder="UOM..."
                          disabled={isReadOnly}
                          error={Boolean(errors[`line_${index}_uomId`])}
                          inputClassName={`w-full h-8 pl-7 pr-6 rounded border text-xs bg-white dark:bg-surface-dark outline-none focus:ring-1 focus:ring-primary disabled:opacity-70 ${
                            errors[`line_${index}_uomId`] ? 'border-rose-300' : 'border-zinc-200 dark:border-border-dark'
                          }`}
                        />
                      </td>
                      <td className="py-2 px-4">
                        {(() => {
                          const prod = productById.get(String(line.productId));
                          const tt = String(prod?.trackingType || '').toUpperCase();
                          const isSerialTracked = tt === 'SERIAL' || tt === 'BATCH_AND_SERIAL' || tt === 'BATCH_SERIAL' || tt === 'BOTH';
                          return (
                            <input
                              type="number"
                              value={isSerialTracked ? 1 : line.quantity}
                              onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                              disabled={isReadOnly || isSerialTracked}
                              title={isSerialTracked ? 'Serialized products must be transferred 1 unit at a time' : undefined}
                              className={`w-full h-8 px-2 rounded border text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 dark:border-border-dark transition-colors outline-none focus:ring-1 focus:ring-primary text-right disabled:bg-zinc-50 disabled:text-zinc-500 disabled:border-zinc-200 ${
                                errors[`line_${index}_quantity`] ? 'border-rose-300' : 'border-zinc-200'
                              }`}
                            />
                          );
                        })()}
                      </td>
                      <td className="py-2 px-4">
                        <input
                          type="number"
                          value={line.unitCost}
                          onChange={(e) => handleLineChange(index, 'unitCost', e.target.value)}
                          disabled={isReadOnly}
                          className="w-full h-8 px-2 rounded border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark text-zinc-900 dark:text-zinc-100 transition-colors outline-none focus:border-primary focus:ring-1 focus:ring-primary text-right disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-4 min-w-[160px]">
                        <ComboBox
                          value={line.sourceLocationId}
                          onChange={(val) => handleLineChange(index, 'sourceLocationId', val || '')}
                          options={srcLocationOptions}
                          placeholder="Source location..."
                          disabled={isReadOnly}
                          inputClassName="w-full h-8 pl-7 pr-6 rounded border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-70"
                        />
                      </td>
                      <td className="py-2 px-4 min-w-[160px]">
                        <ComboBox
                          value={line.destinationLocationId}
                          onChange={(val) => handleLineChange(index, 'destinationLocationId', val || '')}
                          options={destLocationOptions}
                          placeholder="Dest location..."
                          disabled={isReadOnly}
                          inputClassName="w-full h-8 pl-7 pr-6 rounded border border-zinc-200 dark:border-border-dark text-xs bg-white dark:bg-surface-dark outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-70"
                        />
                      </td>
                      {!isReadOnly && (
                        <td className="py-2 px-4 text-center">
                          <button
                            onClick={() => removeLine(index)}
                            className="p-1.5 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 rounded transition-colors mx-auto block"
                            title="Remove Line"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
              {lines.length > 0 && (
                <tfoot className="bg-[var(--color-surface-2)]/60 border-t border-[var(--color-border)] text-xs font-bold text-zinc-800 dark:text-[#E6E8EE]">
                  <tr>
                    <td colSpan={4} className="py-3 px-4 text-right text-zinc-500 uppercase tracking-wider text-[10px]">
                      Totals ({lines.length} {lines.length === 1 ? 'line' : 'lines'})
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0).toLocaleString()}
                    </td>
                    <td colSpan={isReadOnly ? 3 : 4} className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-[#34C38F]">
                      ₹{lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitCost) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
            </div>
          </div>
        </div>

      </div>
      </div>
    </div>
  );
}
