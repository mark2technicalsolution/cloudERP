import React, { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2, PackageOpen, AlertCircle, Sparkles, Pencil } from 'lucide-react';
import { openingStocksApi } from '../../../api/inventory/openingStocks';
import SerialPicker from '../components/SerialPicker';
import BatchPicker from '../components/BatchPicker';
import { requiresBatch, requiresSerial } from '../stockEntry.js';
import { businessDate, selectBusinessZone } from '../../../utils/businessDate';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import {
  useOpeningStockDetail,
  useOpeningStockCreate,
  useWarehouseList,
  useProductList,
} from '../../../api/inventory';
import { useWarehouseLocationList } from '../../../api/inventory/hooks/useWarehouseLocation';
import { useRoutePath } from '../../../hooks/useRoutePath';
import WorkflowActionButtons from '../../workflows/components/WorkflowActionButtons';
import PageHeader from '../../../components/common/PageHeader';
import { Card } from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import ComboBox from '../../../components/common/ComboBox';
import CustomSelect from '../../../components/common/CustomSelect';
import ProductCombobox from '../components/ProductCombobox';

const inputCls =
  'w-full h-9 px-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none transition-colors focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15';
const cellInputCls =
  'w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none focus:border-[var(--color-primary)]';

export default function OpeningStockDetails() {
  const zone = useSelector(selectBusinessZone);
  const activeCompanyId = useSelector(
    (state) => state.auth?.currentCompany?.id || state.company?.currentCompany?.id || state.company?.activeCompanyId || null
  );
  const { id, companyId: routeCompanyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { buildPath } = useRoutePath();

  const isNew = id === 'new';

  const { openingStock, isLoading: isFetching } = useOpeningStockDetail(isNew ? null : id);
  const createMutation = useOpeningStockCreate();

  const [formData, setFormData] = useState({
    openingStockNo: '',
    openingDate: businessDate(zone),
    warehouseId: '',
    status: 'DRAFT',
    remarks: '',
    lines: [],
  });

  const { warehouses } = useWarehouseList({ status: 'ACTIVE' }, { size: 100 });
  const { products } = useProductList({ status: 'ACTIVE' }, { size: 200 });
  const { locations } = useWarehouseLocationList(
    { warehouseId: formData.warehouseId },
    { size: 200 },
    { skip: !formData.warehouseId }
  );

  const [errors, setErrors] = useState({});
  const [isAutoNumber, setIsAutoNumber] = useState(true);
  const [isFetchingNextNo, setIsFetchingNextNo] = useState(false);

  const openingYear = useMemo(() => {
    if (formData.openingDate && /^\d{4}/.test(formData.openingDate)) {
      return formData.openingDate.slice(0, 4);
    }
    return String(new Date().getFullYear());
  }, [formData.openingDate]);

  useEffect(() => {
    if (!isNew || !isAutoNumber) return;
    let active = true;
    setIsFetchingNextNo(true);
    openingStocksApi
      .getNextNumber({
        warehouseId: formData.warehouseId || undefined,
        openingDate: formData.openingDate || undefined,
      })
      .then((res) => {
        if (!active) return;
        const nextNo = res?.openingStockNo || res?.documentNumber;
        if (nextNo) {
          setFormData((prev) => ({ ...prev, openingStockNo: nextNo }));
        }
      })
      .catch(() => {
        if (!active) return;
        setFormData((prev) => ({
          ...prev,
          openingStockNo: prev.openingStockNo || `OS-${openingYear}-001`,
        }));
      })
      .finally(() => {
        if (active) setIsFetchingNextNo(false);
      });
    return () => {
      active = false;
    };
  }, [isNew, isAutoNumber, openingYear, formData.warehouseId]);

  useEffect(() => {
    if (openingStock && !isNew) {
      setFormData({
        openingStockNo: openingStock.openingStockNo || '',
        openingDate: openingStock.openingDate ? openingStock.openingDate.split('T')[0] : '',
        warehouseId: openingStock.warehouseId || '',
        status: openingStock.status || 'DRAFT',
        remarks: openingStock.remarks || '',
        lines: openingStock.lines || [],
      });
    }
  }, [openingStock, isNew]);

  useEffect(() => {
    if (isNew && !formData.warehouseId && warehouses?.length > 0) {
      setFormData((prev) => ({ ...prev, warehouseId: warehouses[0].id }));
    }
  }, [warehouses, isNew, formData.warehouseId]);

  useEffect(() => {
    const prefillId = location.state?.prefillProductId;
    if (!isNew || !prefillId || formData.lines.length > 0 || !products?.length) return;
    const prod = products.find((p) => String(p.id) === String(prefillId));
    if (!prod) return;
    const unitCost = Number(prod.standardCost || 0);
    const defaultLocId = validLocations?.length > 0 ? validLocations[0].id : '';
    setFormData((prev) => ({
      ...prev,
      lines: [
        {
          id: Date.now().toString(),
          productId: prod.id,
          warehouseLocationId: defaultLocId,
          batchId: null,
          serialId: null,
          quantity: 1,
          unitCost,
          totalValue: unitCost,
          uomId: prod.baseUomId || '',
        },
      ],
    }));
  }, [isNew, location.state?.prefillProductId, products, validLocations, formData.lines.length]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (name === 'warehouseId') {
        updated.lines = prev.lines.map((line) => ({ ...line, warehouseLocationId: '' }));
      }
      return updated;
    });
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validLocations = useMemo(() => {
    return (locations || []).filter((l) => !formData.warehouseId || l.warehouseId === formData.warehouseId);
  }, [locations, formData.warehouseId]);

  const handleAddLine = () => {
    const defaultLocId = validLocations?.length > 0 ? validLocations[0].id : '';
    setFormData((prev) => ({
      ...prev,
      lines: [
        ...prev.lines,
        {
          id: Date.now().toString(),
          productId: '',
          warehouseLocationId: defaultLocId,
          batchId: null,
          serialId: null,
          quantity: 1,
          unitCost: 0,
          totalValue: 0,
          uomId: '',
        },
      ],
    }));
  };

  const handleRemoveLine = (index) => {
    setFormData((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
  };

  const handleLineChange = (index, field, value) => {
    setFormData((prev) => {
      const newLines = [...prev.lines];

      if (field === 'productId') {
        const prod = products?.find((p) => p.id === value);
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
          totalValue: qty * cost,
        };
      } else if (field === 'batchId') {
        newLines[index] = {
          ...newLines[index],
          batchId: value || null,
          serialId: null,
        };
      } else if (['quantity', 'unitCost', 'totalValue'].includes(field)) {
        newLines[index] = { ...newLines[index], [field]: Number(value) };
        if (field === 'quantity' || field === 'unitCost') {
          const qty = field === 'quantity' ? Number(value) : newLines[index].quantity;
          const cost = field === 'unitCost' ? Number(value) : newLines[index].unitCost;
          newLines[index].totalValue = qty * cost;
        }
      } else {
        newLines[index] = { ...newLines[index], [field]: value };
      }

      return { ...prev, lines: newLines };
    });
  };

  const validate = () => {
    const newErrors = {};
    if (!(isNew && isAutoNumber) && !formData.openingStockNo?.trim()) {
      newErrors.openingStockNo = 'Document No is required';
    }
    if (!formData.warehouseId?.trim()) newErrors.warehouseId = 'Warehouse is required';
    if (!formData.openingDate) newErrors.openingDate = 'Date is required';

    if (formData.lines.length === 0) {
      newErrors.lines = 'At least one line item is required.';
    } else {
      formData.lines.forEach((line, idx) => {
        const selected = products.find((row) => row.id === line.productId);
        if (line.productId && !selected?.trackingType) {
          newErrors.serial = 'Product tracking details unavailable. Select a verified product.';
        }
        if (requiresBatch(selected?.trackingType) && !line.batchId) {
          newErrors.serial = 'Batch is required for batch-tracked products.';
        }
        if (line.serialId && formData.lines.some((other, j) => j !== idx && other.serialId === line.serialId)) {
          newErrors.serial = 'Choose a different serial for each unit.';
        }
        if (requiresSerial(selected?.trackingType) && (!line.serialId || Number(line.quantity) !== 1)) {
          newErrors.serial = 'Select one serial per unit for serial-tracked products.';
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
        openingStockNo: formData.openingStockNo?.trim() || undefined,
        autoGenerateNo: Boolean(isNew && isAutoNumber),
        openingDate: formData.openingDate,
        warehouseId: formData.warehouseId,
        status: formData.status || 'DRAFT',
        remarks: formData.remarks || '',
        lines: formData.lines.map((line) => ({
          productId: line.productId,
          warehouseLocationId: line.warehouseLocationId,
          uomId: line.uomId,
          quantity: Number(line.quantity),
          unitCost: Number(line.unitCost),
          totalValue: Number(line.totalValue || Number(line.quantity) * Number(line.unitCost)),
          batchId: line.batchId || null,
          serialId: line.serialId || null,
        })),
      };

      if (isNew) {
        const created = await createMutation.mutateAsync(payload);
        dispatch(addAlert({ type: 'success', message: 'Opening Stock created successfully' }));
        const resolvedCompanyId = routeCompanyId || created?.companyId || created?.data?.companyId || activeCompanyId;
        const returnTo = location.state?.returnTo;
        const targetPath = returnTo
          ? returnTo
          : resolvedCompanyId
            ? `/company/${resolvedCompanyId}/inventory/opening-stocks`
            : buildPath('/inventory/opening-stocks');
        navigate(targetPath || '/inventory/opening-stocks', {
          replace: true,
          state: returnTo ? { refreshStock: true } : undefined,
        });
      }
    } catch (error) {
      const backendData = error?.response?.data?.data;
      let errMsg = error?.response?.data?.message || 'Operation failed';
      if (backendData && typeof backendData === 'object') {
        const details = Object.values(backendData).filter(Boolean).join(', ');
        if (details) errMsg = details;
      }
      if (error?.response?.status === 409 || String(errMsg).toLowerCase().includes('duplicate')) {
        setErrors((prev) => ({ ...prev, openingStockNo: errMsg }));
      }
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const isLoading = createMutation.isLoading || (isFetching && !isNew);

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)]">
      <PageHeader
        title={isNew ? 'New Opening Stock' : `Opening Stock: ${formData.openingStockNo}`}
        description="Initialize physical inventory balances for a warehouse."
        icon={PackageOpen}
      >
        <div className="flex items-center gap-2.5">
          <Button variant="ghost" size="md" icon={ArrowLeft} onClick={() => navigate(-1)}>
            Back
          </Button>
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
          <Button variant="secondary" size="md" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={Save}
            loading={isLoading}
            disabled={isLoading || !isNew}
            onClick={handleSubmit}
          >
            {isNew ? 'Create Document' : 'Read only'}
          </Button>
        </div>
      </PageHeader>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Header Information */}
          <div className="lg:col-span-4 space-y-4">
            <Card title="Document Details" bodyClassName="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-[var(--color-text-secondary)] flex items-center gap-1.5">
                    <span>Document Number <span className="text-rose-500">*</span></span>
                    {isNew && isAutoNumber && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        <Sparkles size={10} />
                        Auto
                      </span>
                    )}
                  </label>
                  {isNew && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoNumber((prev) => !prev);
                        if (errors.openingStockNo) {
                          setErrors((prev) => ({ ...prev, openingStockNo: null }));
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
                    >
                      {isAutoNumber ? (
                        <>
                          <Pencil size={11} />
                          <span>Edit</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={11} />
                          <span>Auto</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  name="openingStockNo"
                  value={formData.openingStockNo}
                  onChange={handleChange}
                  readOnly={isNew && isAutoNumber}
                  placeholder={isFetchingNextNo ? 'Generating...' : 'e.g. OS-2026-001'}
                  className={`${inputCls} ${isNew && isAutoNumber ? 'bg-zinc-50 dark:bg-[#1D212C] text-zinc-700 cursor-default' : ''} ${errors.openingStockNo ? 'border-rose-400 focus:border-rose-500' : ''}`}
                />
                {errors.openingStockNo && (
                  <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.openingStockNo}</p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                  Warehouse <span className="text-rose-500">*</span>
                </label>
                <ComboBox
                  value={formData.warehouseId}
                  onChange={(val) => {
                    handleChange({ target: { name: 'warehouseId', value: val || '' } });
                  }}
                  options={(warehouses || []).map((w) => ({
                    value: w.id,
                    label: w.warehouseName || w.name || String(w.id),
                    subLabel: w.warehouseCode || w.code || 'WH',
                  }))}
                  placeholder="Select Warehouse..."
                  error={Boolean(errors.warehouseId)}
                  required
                  inputClassName={`${inputCls} pl-8 pr-8 ${errors.warehouseId ? 'border-rose-400 focus:border-rose-500' : ''}`}
                />
                {errors.warehouseId && (
                  <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.warehouseId}</p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                  Opening Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  name="openingDate"
                  value={formData.openingDate}
                  onChange={handleChange}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                  Status
                </label>
                <CustomSelect
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  options={[
                    { value: 'DRAFT', label: 'Draft' },
                    { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
                    { value: 'APPROVED', label: 'Approved' },
                  ]}
                  size="md"
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[var(--color-text-secondary)] mb-1.5 block">
                  Remarks
                </label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Add any notes here..."
                  className="w-full p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] text-xs outline-none transition-colors focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 resize-none"
                />
              </div>
            </Card>

            <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-4 border border-amber-200 dark:border-amber-800/50 flex gap-3 text-amber-800 dark:text-amber-200">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold">Important Note</p>
                <p>
                  Once an opening stock document is <b>APPROVED</b>, it will automatically generate corresponding stock
                  ledger entries. This action cannot be reversed without administrative privileges.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Line Items Grid */}
          <div className="lg:col-span-8">
            <Card
              title="Line Items"
              subtitle="Select products, storage locations, and required batch/serial tracking."
              action={
                <Button variant="secondary" size="sm" icon={Plus} onClick={handleAddLine}>
                  Add Item
                </Button>
              }
              bodyClassName="p-0"
            >
              {errors.lines && (
                <div className="p-3 mx-5 mt-4 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <AlertCircle size={14} /> {errors.lines}
                </div>
              )}

              {errors.serial && (
                <div
                  role="alert"
                  className="p-3 mx-5 mt-4 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 rounded-lg text-xs font-semibold flex items-center gap-2"
                >
                  <AlertCircle size={14} /> {errors.serial}
                </div>
              )}

              {formData.lines.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                  <PackageOpen size={34} className="text-zinc-300 dark:text-zinc-600 mb-3" />
                  <p className="text-sm font-semibold text-[var(--color-text-primary)]">No items added</p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-xs">
                    Click &apos;Add Item&apos; to start building this opening stock document.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] text-[10px] uppercase tracking-wider text-[var(--color-text-muted)] font-bold bg-[var(--color-surface-2)]/50">
                        <th className="px-3 py-2.5 w-10 text-center">#</th>
                        <th className="px-3 py-2.5 min-w-[200px]">Product *</th>
                        <th className="px-3 py-2.5 min-w-[150px]">Location *</th>
                        <th className="px-3 py-2.5 w-24">Qty *</th>
                        <th className="px-3 py-2.5 w-28">Unit Cost</th>
                        <th className="px-3 py-2.5 w-28">Total Value</th>
                        <th className="px-3 py-2.5 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {formData.lines.map((line, index) => {
                        const selectedProduct = products?.find((row) => row.id === line.productId);
                        const needBatch = isNew && requiresBatch(selectedProduct?.trackingType);
                        const needSerial = isNew && requiresSerial(selectedProduct?.trackingType);

                        return (
                          <React.Fragment key={line.id || index}>
                            <tr className="border-b border-[var(--color-border)]/70 hover:bg-[var(--color-surface-2)]/30 transition-colors group">
                              <td className="px-3 py-2.5 text-center text-xs font-medium text-[var(--color-text-muted)]">
                                {index + 1}
                              </td>
                              <td className="px-3 py-2.5">
                                <ProductCombobox
                                  value={line.productId}
                                  onChange={(val) => handleLineChange(index, 'productId', val || '')}
                                  error={Boolean(errors[`line_${index}_productId`])}
                                  placeholder="Search product..."
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <ComboBox
                                  value={line.warehouseLocationId}
                                  onChange={(val) => handleLineChange(index, 'warehouseLocationId', val || '')}
                                  options={(validLocations || []).map((l) => ({
                                    value: l.id,
                                    label: l.locationName || l.locationCode || String(l.id),
                                    subLabel: l.locationType || 'ZONE',
                                  }))}
                                  placeholder="Select location..."
                                  error={Boolean(errors[`line_${index}_locationId`])}
                                  inputClassName={`${cellInputCls} pl-8 pr-8 ${errors[`line_${index}_locationId`] ? 'border-rose-400 bg-rose-50/40' : ''}`}
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={line.quantity}
                                  onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                                  className={`${cellInputCls} ${
                                    errors[`line_${index}_quantity`] ? 'border-rose-400 bg-rose-50/40' : ''
                                  }`}
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={line.unitCost}
                                  onChange={(e) => handleLineChange(index, 'unitCost', e.target.value)}
                                  className={cellInputCls}
                                />
                              </td>
                              <td className="px-3 py-2.5">
                                <input
                                  type="number"
                                  readOnly
                                  value={line.totalValue}
                                  className="w-full h-8 px-2.5 rounded-lg border border-transparent bg-[var(--color-surface-2)]/60 text-[var(--color-text-primary)] font-semibold text-xs outline-none cursor-not-allowed"
                                  tabIndex={-1}
                                />
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  icon={Trash2}
                                  onClick={() => handleRemoveLine(index)}
                                  title="Remove Line"
                                  className="text-zinc-400 hover:text-rose-600"
                                />
                              </td>
                            </tr>
                            {(needBatch || needSerial || (!isNew && (line.batchId || line.serialId))) && (
                              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/25">
                                <td />
                                <td colSpan={6} className="px-3 py-2.5">
                                  {isNew ? (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      {needBatch && (
                                        <BatchPicker
                                          key={`batch-${line.productId}`}
                                          entry={line}
                                          onSelect={(val) => handleLineChange(index, 'batchId', val)}
                                        />
                                      )}
                                      {needSerial && (
                                        <div className={needBatch ? 'md:col-span-2' : 'md:col-span-3'}>
                                          <SerialPicker
                                            key={`serial-${line.productId}`}
                                            entry={line}
                                            onSelect={(val) => handleLineChange(index, 'serialId', val)}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap gap-4 text-[11px] text-[var(--color-text-muted)]">
                                      {line.batchId && (
                                        <span>
                                          Batch ID: <span className="font-mono text-[var(--color-text-primary)]">{line.batchId}</span>
                                        </span>
                                      )}
                                      {line.serialId && (
                                        <span>
                                          Serial ID: <span className="font-mono text-[var(--color-text-primary)]">{line.serialId}</span>
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
