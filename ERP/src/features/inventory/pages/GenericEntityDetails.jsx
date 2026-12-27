import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, FileText, LayoutDashboard, AlertCircle, Loader2, Package, Tag, 
  Warehouse, MapPin, IndianRupee, BookOpen, Hash, Copy, Check, Shield, 
  Clock, Calendar, CheckCircle2, XCircle, Activity, ArrowRightLeft, Boxes,
  Building2, Layers, Cpu, Database
} from 'lucide-react';
import apiClient from '../../../api/common/client';
import { format } from 'date-fns';
import EntityHeader from '../../../components/common/EntityHeader';
import DetailsSummaryStrip from '../../../components/common/DetailsSummaryStrip';
import ErrorState from '../../../components/common/ErrorState';
import EmptyState from '../../../components/common/EmptyState';
import DetailsTabs from '../../../components/common/DetailsTabs';
import PageContainer from '../../../components/layout/PageContainer';
import { PageLoader } from '../../../components/common/SkeletonLoader';

/**
 * Copyable ID Badge Component
 */
function CopyableIdBadge({ value, label }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    if (!value || value === '-') return;
    navigator.clipboard.writeText(String(value));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!value || value === '-') {
    return <span className="text-zinc-400 dark:text-zinc-600 font-mono text-xs">-</span>;
  }

  return (
    <div className="inline-flex items-center gap-1.5 group max-w-full">
      <span 
        className="font-mono text-xs text-zinc-700 dark:text-[#A0A6B5] bg-zinc-100 dark:bg-[#1D212C] px-2 py-0.5 rounded border border-zinc-200/60 dark:border-[#2A2F3D] truncate select-all" 
        title={String(value)}
      >
        {String(value)}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-[#E6E8EE] rounded hover:bg-zinc-200/50 dark:hover:bg-[#2A2F3D] transition-colors shrink-0"
        title={copied ? "Copied!" : `Copy ${label || 'ID'}`}
      >
        {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
      </button>
    </div>
  );
}

/**
 * Reusable Information Card for Generic Entity Details
 */
function SectionInfoCard({ title, icon: Icon, badge, children, className = '' }) {
  return (
    <div className={`bg-[var(--color-surface)] rounded-none border border-zinc-200/80 dark:border-[#2A2F3D] overflow-hidden ${className}`}>
      <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/60 flex items-center justify-between gap-3">
        <h3 className="font-bold text-zinc-800 dark:text-[#E6E8EE] text-[13px] tracking-tight flex items-center gap-2">
          {Icon && (
            <span className="p-1 rounded-md bg-zinc-100 dark:bg-[#161922] text-zinc-600 dark:text-[#4C8DFF]">
              <Icon size={15} />
            </span>
          )}
          {title}
        </h3>
        {badge && (
          <div>{badge}</div>
        )}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

/**
 * Reusable Field Row Component
 */
function FieldRow({ label, value, mono = false, highlight = false, isBadge = false, badgeVariant = 'default' }) {
  let renderedValue = value;

  if (renderedValue === null || renderedValue === undefined || renderedValue === '') {
    renderedValue = <span className="text-zinc-400 dark:text-zinc-600">-</span>;
  } else if (isBadge) {
    const isSuccess = badgeVariant === 'success' || renderedValue === 'Yes' || renderedValue === 'ACTIVE' || renderedValue === 'COMPLETED' || renderedValue === 'POSTED';
    const isDanger = badgeVariant === 'danger' || renderedValue === 'No' || renderedValue === 'INACTIVE' || renderedValue === 'CANCELLED' || renderedValue === 'REJECTED';
    const isWarning = badgeVariant === 'warning' || renderedValue === 'PENDING' || renderedValue === 'DRAFT';

    const badgeCls = isSuccess
      ? 'bg-emerald-50 dark:bg-[#34C38F]/15 text-emerald-700 dark:text-[#34C38F] border-emerald-200 dark:border-[#34C38F]/30'
      : isDanger
      ? 'bg-rose-50 dark:bg-[#F0616D]/15 text-rose-700 dark:text-[#F0616D] border-rose-200 dark:border-[#F0616D]/30'
      : isWarning
      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
      : 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] border-zinc-200 dark:border-[#2A2F3D]';

    renderedValue = (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border ${badgeCls}`}>
        {String(value)}
      </span>
    );
  } else if (mono) {
    renderedValue = (
      <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE] bg-zinc-100/80 dark:bg-[#1D212C] px-2 py-0.5 rounded border border-zinc-200/50 dark:border-[#2A2F3D]">
        {String(value)}
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] truncate">
        {label}
      </dt>
      <dd className={`text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] break-words ${highlight ? 'text-primary dark:text-[#4C8DFF]' : ''}`}>
        {renderedValue}
      </dd>
    </div>
  );
}

/**
 * Generic Details Page for any inventory entity.
 * Uses rich enterprise ERP aesthetics matching the website theme.
 */
export default function GenericEntityDetails({ endpoint, entityName }) {
  const { id, companyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const prefetchedEntity = location.state?.prefetchedEntity;
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [resolvedProductName, setResolvedProductName] = useState(null);
  const [showDeveloperIds, setShowDeveloperIds] = useState(false);
  const [copiedIdKey, setCopiedIdKey] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiClient.get(`${endpoint}/${id}`, {
          params: companyId ? { companyId } : undefined,
        });
        if (isMounted) {
          let detailData = res.data?.data || res.data;
          if (prefetchedEntity && String(prefetchedEntity.id) === String(id)) {
            detailData = { ...prefetchedEntity, ...Object.fromEntries(Object.entries(detailData || {}).filter(([, v]) => v !== null && v !== undefined && v !== '')) };
          }
          if (endpoint === '/api/inventory/products') {
            if (!detailData?.productName && !detailData?.sku) {
              try {
                const listRes = await apiClient.get('/api/inventory/products', {
                  params: { page: 0, size: 1000, ...(companyId ? { companyId } : {}) },
                });
                const list = listRes.data?.data || listRes.data?.content || (Array.isArray(listRes.data) ? listRes.data : []);
                const found = Array.isArray(list) ? list.find((item) => String(item?.id) === String(id)) : null;
                if (found) {
                  detailData = { ...found, ...Object.fromEntries(Object.entries(detailData || {}).filter(([, v]) => v !== null && v !== undefined && v !== '')) };
                }
              } catch (_) {
                // Keep whatever detailData we already have
              }
            }
          }
          if (!isMounted) return;
          setData(detailData);
          setLoading(false);
          if (detailData?.productId && endpoint !== '/api/inventory/products') {
            apiClient.get(`/api/inventory/products/${detailData.productId}`, {
              params: companyId ? { companyId } : undefined,
            })
              .then(pRes => {
                if (isMounted) {
                  const p = pRes.data?.data || pRes.data;
                  if (p?.productName) {
                    setResolvedProductName(`${p.productName}${p.sku ? ` (${p.sku})` : ''}`);
                  }
                }
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        if (err?.response?.status === 404 && endpoint === '/api/inventory/products') {
          if (prefetchedEntity && String(prefetchedEntity.id) === String(id)) {
            if (isMounted) {
              setData(prefetchedEntity);
              setError(null);
              setLoading(false);
            }
            return;
          }
          try {
            const listRes = await apiClient.get('/api/inventory/products', {
              params: {
                page: 0,
                size: 1000,
                ...(companyId ? { companyId } : {}),
              },
            });
            const list = listRes.data?.data || listRes.data?.content || (Array.isArray(listRes.data) ? listRes.data : []);
            const found = Array.isArray(list) ? list.find((item) => String(item?.id) === String(id)) : null;
            if (found && isMounted) {
              setData(found);
              setError(null);
              setLoading(false);
              return;
            }
          } catch (_) {
            // Fall through to report original error
          }
        }
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to load details');
          setLoading(false);
        }
      }
    };
    if (id && endpoint) fetchDetails();
    return () => { isMounted = false; };
  }, [id, companyId, endpoint, retryCount, prefetchedEntity]);

  const handleBack = () => {
    navigate('..', { relative: 'path' });
  };

  const formatKey = (key) => {
    const raw = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .replace(/^./, str => str.toUpperCase())
      .trim();
    return raw
      .replace(/\bUom\b/g, 'UOM')
      .replace(/\bHsn Sac\b/g, 'HSN / SAC')
      .replace(/\bHsn\b/g, 'HSN')
      .replace(/\bSac\b/g, 'SAC')
      .replace(/\bSku\b/g, 'SKU')
      .replace(/\bId\b/g, 'ID')
      .replace(/\bGst\b/g, 'GST')
      .replace(/\bCogs\b/g, 'COGS')
      .replace(/\bGl\b/g, 'GL')
      .replace(/\bMrp\b/g, 'MRP');
  };

  const formatValue = (key, val) => {
    if (val === null || val === undefined || val === '') return '-';
    if (key === 'productId') {
      return resolvedProductName ? `${resolvedProductName} [ID: ${val}]` : val;
    }
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (typeof val === 'number') {
      if (
        key.toLowerCase().includes('cost') || 
        key.toLowerCase().includes('price') || 
        key.toLowerCase().includes('amount') || 
        key.toLowerCase().includes('value')
      ) {
        return `₹${val.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
      }
      return val.toLocaleString(undefined);
    }
    if (typeof val === 'string') {
      if (val.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
        try { return format(new Date(val), 'dd MMM yyyy, hh:mm a'); } catch (e) { return val; }
      }
      return val;
    }
    return String(val);
  };

  const formatNestedObject = (obj) => {
    if (!obj || typeof obj !== 'object') return '-';
    if (obj.code && obj.name) return `${obj.code} — ${obj.name}`;
    if (obj.name && (obj.city || obj.state || obj.addressLine1)) {
      return [obj.name, obj.addressLine1, obj.city, obj.state, obj.postalCode].filter(Boolean).join(', ');
    }
    const nonEmptyEntries = Object.entries(obj).filter(
      ([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'id' && !k.endsWith('Id') && typeof v !== 'object'
    );
    if (nonEmptyEntries.length === 1 && nonEmptyEntries[0][0] === 'name') {
      return String(nonEmptyEntries[0][1]);
    }
    if (obj.name && nonEmptyEntries.length <= 2) return String(obj.name);
    const parts = nonEmptyEntries.map(([k, v]) => `${formatKey(k)}: ${formatValue(k, v)}`);
    return parts.length > 0 ? parts.join(' • ') : '-';
  };

  // ─── Extract Highlights / KPI Metrics ─────────────────────────────────────
  const kpiMetrics = useMemo(() => {
    if (!data) return [];
    const metrics = [];

    // 1. Quantity
    const qtyVal = data.quantity ?? data.qty ?? data.totalQuantity ?? data.availableQuantity ?? data.transferredQuantity ?? data.reservedQuantity ?? data.stockSummary?.totalQuantity;
    if (qtyVal !== undefined && qtyVal !== null) {
      metrics.push({
        title: data.reservedQuantity !== undefined && data.quantity === undefined ? 'Reserved Quantity' : 'Quantity',
        value: typeof qtyVal === 'number' ? qtyVal.toLocaleString() : qtyVal,
        subtitle: data.uom?.code || data.uom?.name || (typeof data.uom === 'string' ? data.uom : null) || data.unitOfMeasure || data.baseUomCode || 'Units',
        icon: Boxes,
        valueClass: 'text-zinc-900 dark:text-[#E6E8EE]'
      });
    }

    if (data.releasedQuantity !== undefined && data.releasedQuantity !== null) {
      metrics.push({
        title: 'Released Quantity',
        value: typeof data.releasedQuantity === 'number' ? data.releasedQuantity.toLocaleString() : data.releasedQuantity,
        subtitle: 'Released / Consumed',
        icon: CheckCircle2,
        valueClass: 'text-zinc-900 dark:text-[#E6E8EE]'
      });
    }

    // 2. Stock Value / Total Amount
    const valAmount = data.stockValue ?? data.totalValue ?? data.totalCost ?? data.totalAmount ?? data.amount ?? data.stockSummary?.totalStockValue;
    if (valAmount !== undefined && valAmount !== null && typeof valAmount === 'number') {
      metrics.push({
        title: 'Stock Value',
        value: `₹${valAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        subtitle: data.currencyCode || data.pricing?.currency || 'INR Base',
        icon: IndianRupee,
        valueClass: 'text-emerald-600 dark:text-[#34C38F]'
      });
    }

    // 3. Average / Unit Cost
    const unitCost = data.averageCost ?? data.unitCost ?? data.inventoryCost ?? data.unitPrice ?? data.cost ?? data.pricing?.standardCost ?? data.standardCost;
    if (unitCost !== undefined && unitCost !== null && typeof unitCost === 'number') {
      metrics.push({
        title: data.averageCost !== undefined ? 'Average Cost' : 'Standard Cost',
        value: `₹${unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        subtitle: 'Per unit cost',
        icon: Activity,
        valueClass: 'text-blue-600 dark:text-[#4C8DFF]'
      });
    }

    // 4. Selling Price (if available from pricing info)
    const sellPrice = data.pricing?.sellingPrice ?? data.sellingPrice;
    if (sellPrice !== undefined && sellPrice !== null && typeof sellPrice === 'number') {
      metrics.push({
        title: 'Selling Price',
        value: `₹${sellPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        subtitle: data.pricing?.currency || data.currencyCode || 'INR',
        icon: Tag,
        valueClass: 'text-zinc-900 dark:text-[#E6E8EE]'
      });
    }

    // 5. Valuation Method / Direction
    const methodVal = data.valuationMethod ?? data.inventorySettings?.valuationMethod ?? data.method ?? data.direction ?? data.movementType ?? data.type;
    if (methodVal) {
      metrics.push({
        title: 'Valuation Method',
        value: String(methodVal),
        subtitle: data.valuationDate ? `As of ${formatValue('valuationDate', data.valuationDate)}` : 'Inventory Policy',
        icon: Layers,
        valueClass: 'text-[var(--color-primary)] dark:text-[var(--color-primary)]'
      });
    }

    return metrics;
  }, [data]);

  // ─── Partition Data Fields into Semantic Categories ───────────────────────
  const fieldGroups = useMemo(() => {
    if (!data) return { itemFields: [], locationFields: [], financeFields: [], glFields: [], systemIds: [], generalFields: [] };

    const isLocationEntity = Boolean(data.locationName || data.locationCode);
    const itemKeys = ['name', 'code', ...(isLocationEntity ? [] : ['isActive']), 'productName', 'productId', 'productCode', 'categoryName', 'categoryCode', 'sku', 'productCategory', 'batchNumber', 'serialNumber', 'description', 'notes', 'uom', 'unitOfMeasure'];
    const locationKeys = ['warehouseName', 'warehouseCode', 'warehouseId', 'locationName', 'locationCode', 'locationType', 'locationId', ...(isLocationEntity ? ['isActive'] : []), 'stockMovementNo', 'stockMovementId', 'sourceWarehouseName', 'targetWarehouseName', 'direction', 'movementType', 'movementDate', 'valuationDate'];
    const financeKeys = ['stockValue', 'averageCost', 'inventoryCost', 'cogsAmount', 'valuationMethod', 'unitPrice', 'price', 'sellingPrice', 'purchasePrice', 'costPrice', 'mrp', 'taxRate', 'gstRate', 'rate', 'currencyCode', 'currency', 'totalCost', 'totalValue', 'totalAmount', 'minQuantity', 'maxQuantity', 'priceType', 'effectiveFrom', 'effectiveTo'];
    const glKeys = ['glPostingRequired', 'glPosted', 'glJournalEntryId', 'journalEntryId', 'accountId', 'accountCode', 'accountName', 'fiscalYearId', 'periodId', 'periodCode'];
    const excludedFromDisplay = ['id', 'items', 'lineItems', 'createdAt', 'updatedAt', 'createdBy', 'updatedBy', 'isDeleted', 'version', 'deleted', 'audit', 'metadata'];

    const itemFields = [];
    const locationFields = [];
    const financeFields = [];
    const glFields = [];
    const systemIds = [];
    const generalFields = [];
    const nestedSections = [];

    // Collect Technical IDs with human-readable labels
    const formatNameCode = (name, code) => {
      if (name && code) return `${name} (${code})`;
      return name || code || null;
    };
    const formatCodeDesc = (code, desc) => {
      if (code && desc) return `${code} - ${desc}`;
      return code || desc || null;
    };
    const resolveFriendlyNameForKey = (key) => {
      if (key === 'id') return data.product?.productName || data.productName || data.name || data.warehouseName || data.locationName || null;
      if (key === 'productId') return data.product?.productName || data.productName || resolvedProductName || null;
      if (key === 'companyId') return data.companyName || data.companyCode || null;
      if (key === 'categoryId') return formatNameCode(data.category?.name || data.categoryName, data.category?.code || data.categoryCode);
      if (key === 'baseUomId' || key === 'uomId') return formatNameCode(data.uom?.name || data.baseUomName, data.uom?.code || data.baseUomCode);
      if (key === 'hsnSacId') return formatCodeDesc(data.hsnSac?.code || data.hsnSacCode, data.hsnSac?.description || data.hsnSacName);
      if (key === 'cogsAccountId') return formatCodeDesc(data.accounting?.cogsAccount?.code, data.accounting?.cogsAccount?.name);
      if (key === 'salesAccountId') return formatCodeDesc(data.accounting?.salesAccount?.code, data.accounting?.salesAccount?.name);
      if (key === 'purchaseAccountId') return formatCodeDesc(data.accounting?.purchaseAccount?.code, data.accounting?.purchaseAccount?.name);
      if (key === 'inventoryAccountId') return formatCodeDesc(data.accounting?.inventoryAccount?.code, data.accounting?.inventoryAccount?.name);
      if (key === 'warehouseId') return data.warehouseName || data.warehouseCode || null;
      if (key === 'locationId') return data.locationName || data.locationCode || null;
      if (key === 'stockMovementId') return data.stockMovementNo || null;
      return null;
    };

    const seenIdKeys = new Set();
    const pushSystemId = (key, value, labelOverride = null) => {
      if (value === null || value === undefined || value === '' || seenIdKeys.has(key)) return;
      seenIdKeys.add(key);
      systemIds.push({
        key,
        label: labelOverride || formatKey(key),
        value,
        friendlyName: resolveFriendlyNameForKey(key)
      });
    };

    Object.entries(data).forEach(([key, val]) => {
      if (typeof val === 'object' && val !== null) return;
      if (val === null || val === undefined || val === '') return;
      if (key === 'id' || key === 'companyId' || key.endsWith('Id') || key === 'uuid') {
        pushSystemId(key, val);
      }
    });

    // Also include nested ProductDetailResponse references if flat IDs weren't present
    if (data.category?.id) pushSystemId('categoryId', data.category.id, 'Category ID');
    if (data.uom?.id) pushSystemId('baseUomId', data.uom.id, 'Base UOM ID');
    if (data.hsnSac?.id) pushSystemId('hsnSacId', data.hsnSac.id, 'HSN / SAC ID');
    if (data.accounting?.cogsAccount?.id) pushSystemId('cogsAccountId', data.accounting.cogsAccount.id, 'COGS Account ID');
    if (data.accounting?.salesAccount?.id) pushSystemId('salesAccountId', data.accounting.salesAccount.id, 'Sales Account ID');
    if (data.accounting?.purchaseAccount?.id) pushSystemId('purchaseAccountId', data.accounting.purchaseAccount.id, 'Purchase Account ID');
    if (data.accounting?.inventoryAccount?.id) pushSystemId('inventoryAccountId', data.accounting.inventoryAccount.id, 'Inventory Account ID');

    // Categorize remaining fields (including nested objects and arrays)
    Object.entries(data).forEach(([key, val]) => {
      if (excludedFromDisplay.includes(key)) return;
      if (val === null || val === undefined || val === '') return;

      if (Array.isArray(val)) {
        if (val.length === 0) return;
        const allPrimitives = val.every((v) => v === null || typeof v !== 'object');
        if (allPrimitives) {
          generalFields.push({
            key,
            label: formatKey(key),
            value: val,
            formatted: val.filter((v) => v !== null && v !== undefined).join(', '),
            isBoolean: false,
          });
        } else {
          nestedSections.push({ key, label: formatKey(key), type: 'array', value: val });
        }
        return;
      }

      if (typeof val === 'object') {
        const entries = Object.entries(val).filter(([subKey, v]) => subKey !== 'id' && v !== null && v !== undefined && v !== '');
        if (entries.length === 0) return;
        nestedSections.push({
          key,
          label: formatKey(key),
          type: 'object',
          entries: entries.map(([subKey, subVal]) => ({
            key: subKey,
            label: formatKey(subKey),
            formatted: typeof subVal === 'object' ? formatNestedObject(subVal) : formatValue(subKey, subVal),
            isBoolean: typeof subVal === 'boolean',
          })),
        });
        return;
      }

      if (key === 'companyId' || key.endsWith('Id')) return;

      const fieldObj = {
        key,
        label: formatKey(key),
        value: val,
        formatted: formatValue(key, val),
        isBoolean: typeof val === 'boolean'
      };

      if (itemKeys.includes(key)) {
        itemFields.push(fieldObj);
      } else if (locationKeys.includes(key)) {
        locationFields.push(fieldObj);
      } else if (financeKeys.includes(key)) {
        financeFields.push(fieldObj);
      } else if (glKeys.includes(key)) {
        glFields.push(fieldObj);
      } else {
        generalFields.push(fieldObj);
      }
    });

    return { itemFields, locationFields, financeFields, glFields, systemIds, generalFields, nestedSections };
  }, [data, resolvedProductName]);

  if (loading) return <PageLoader />;

  if (error) {
    return (
      <PageContainer maxWidth="w-full" className="py-8">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-none p-3 max-w-lg mx-auto text-center">
          <ErrorState
            title={`Unable to load ${entityName}`}
            message={error}
            onRetry={() => setRetryCount((c) => c + 1)}
          />
          <button
            type="button"
            onClick={handleBack}
            className="btn-secondary text-xs h-8 px-3 mt-2 inline-flex items-center gap-1.5"
          >
            <ArrowLeft size={14} />
            Go Back
          </button>
        </div>
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer maxWidth="w-full" className="py-8">
        <EmptyState
          icon={Package}
          title={`${entityName} Not Found`}
          description={`We couldn't find the requested ${entityName} record.`}
          action={
            <button
              type="button"
              onClick={handleBack}
              className="btn-secondary text-xs h-8 px-3 inline-flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              Go Back
            </button>
          }
        />
      </PageContainer>
    );
  }

  // ─── Header Information ───────────────────────────────────────────────────
  const title = (resolvedProductName ? `${resolvedProductName} — ${entityName}` : null) 
    || data.productName 
    || data.product?.productName
    || data.reservationNo
    || data.stockMovementNo
    || data.locationName
    || data.name 
    || data.code 
    || data.warehouseName 
    || data.batchNumber 
    || data.serialNumber 
    || `${entityName} Details`;

  const subtitle = data.reservationNo || data.stockMovementNo || data.locationCode || data.code || data.sku || data.product?.sku || data.product?.productCode || data.referenceNumber || (data.id ? data.id.slice(0, 8) : null);
  const isDeleted = Boolean(data.isDeleted || data.deleted);
  const status = data.status || data.product?.status || (isDeleted ? 'DELETED' : 'ACTIVE');
  const updatedAtValue = data.updatedAt || data.audit?.updatedAt || data.metadata?.updatedAt;

  // Metadata chips for EntityHeader
  const headerMetadata = [
    { icon: Hash, label: `${entityName}` },
    ...(subtitle ? [{ icon: Tag, label: subtitle }] : []),
    ...(data.warehouseName ? [{ icon: Warehouse, label: data.warehouseName }] : []),
    ...(updatedAtValue ? [{ icon: Clock, label: `Updated ${formatValue('updatedAt', updatedAtValue)}` }] : [])
  ];

  // KPI Strip bottom slot
  const kpiStripSlot = kpiMetrics.length > 0 ? (
    <DetailsSummaryStrip
      className="border-x-0 border-b-0"
      items={kpiMetrics.map((kpi) => ({
        label: kpi.title,
        value: kpi.value,
        hint: kpi.subtitle,
      }))}
    />
  ) : null;

  const visibleCardCount = [
    fieldGroups.itemFields.length > 0,
    fieldGroups.locationFields.length > 0,
    fieldGroups.financeFields.length > 0,
    fieldGroups.glFields.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="min-h-full pb-0 bg-[var(--color-surface)] text-[var(--color-text-primary)] flex flex-col">
      {/* ── Entity Header ── */}
      <EntityHeader
        onBack={handleBack}
        title={title}
        badge={{
          label: status,
          isActive: !isDeleted && status !== 'INACTIVE' && status !== 'DELETED',
          isDeleted: isDeleted
        }}
        metadata={headerMetadata}
        bottomSlot={kpiStripSlot}
        sticky
      />

      {/* ── Page Content Container ── */}
      <PageContainer maxWidth="w-full" className="gap-0">
        {/* Navigation Tabs Bar */}
        <DetailsTabs
          tabs={[
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'audit', label: 'Audit Log & Lifecycle', icon: Shield },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />

        {/* ── TAB 1: OVERVIEW ── */}
        {activeTab === 'overview' && (
          <div className="space-y-0 animate-slide-up">
            {visibleCardCount > 0 && (
            <div className={`grid grid-cols-1 ${visibleCardCount > 1 ? 'lg:grid-cols-2' : ''} gap-0`}>
              {/* Card 1: Product / Item Details */}
              {fieldGroups.itemFields.length > 0 && (
                <SectionInfoCard title="Item & Product Details" icon={Package}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {fieldGroups.itemFields.map((f) => (
                      <FieldRow 
                        key={f.key} 
                        label={f.label} 
                        value={f.formatted} 
                        mono={f.key === 'sku' || f.key === 'code' || f.key === 'categoryCode'} 
                        highlight={f.key === 'productName' || f.key === 'name' || f.key === 'categoryName'}
                        isBadge={f.isBoolean}
                      />
                    ))}
                  </div>
                </SectionInfoCard>
              )}

              {/* Card 2: Location & Warehouse Movement */}
              {fieldGroups.locationFields.length > 0 && (
                <SectionInfoCard title="Movement & Location" icon={Warehouse}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {fieldGroups.locationFields.map((f) => (
                      <FieldRow 
                        key={f.key} 
                        label={f.label} 
                        value={f.formatted}
                        mono={f.key === 'stockMovementNo' || f.key === 'warehouseCode' || f.key === 'locationCode'}
                        highlight={f.key === 'warehouseName' || f.key === 'locationName'}
                        isBadge={f.isBoolean}
                      />
                    ))}
                  </div>
                </SectionInfoCard>
              )}

              {/* Card 3: Valuation & Financials */}
              {fieldGroups.financeFields.length > 0 && (
                <SectionInfoCard title="Valuation & Costing" icon={IndianRupee}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {fieldGroups.financeFields.map((f) => (
                      <FieldRow 
                        key={f.key} 
                        label={f.label} 
                        value={f.formatted}
                        highlight={f.key === 'stockValue' || f.key === 'averageCost'}
                        isBadge={f.key === 'valuationMethod'}
                        badgeVariant="default"
                      />
                    ))}
                  </div>
                </SectionInfoCard>
              )}

              {/* Card 4: Accounting & General Ledger */}
              {fieldGroups.glFields.length > 0 && (
                <SectionInfoCard title="GL & Accounting Integration" icon={BookOpen}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {fieldGroups.glFields.map((f) => (
                      <FieldRow 
                        key={f.key} 
                        label={f.label} 
                        value={f.formatted}
                        isBadge={f.isBoolean}
                        mono={f.key.toLowerCase().includes('id') || f.key.toLowerCase().includes('entry')}
                      />
                    ))}
                  </div>
                </SectionInfoCard>
              )}
            </div>
            )}

            {/* Card 5: General & Custom Attributes */}
            {fieldGroups.generalFields.length > 0 && (
              <SectionInfoCard title="General Attributes" icon={Layers}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                  {fieldGroups.generalFields.map((f) => (
                    <FieldRow 
                      key={f.key} 
                      label={f.label} 
                      value={f.formatted}
                      isBadge={f.isBoolean || f.key === 'status'}
                    />
                  ))}
                </div>
              </SectionInfoCard>
            )}

            {/* Card 5b: Nested Objects & Arrays returned by backend */}
            {fieldGroups.nestedSections && fieldGroups.nestedSections.map((section) => {
              const isWarehousesTable = section.key === 'warehouses' && section.type === 'array';
              const SectionIcon = isWarehousesTable ? Warehouse : section.key === 'uom' ? Layers : section.key === 'pricing' ? IndianRupee : section.key === 'accounting' ? BookOpen : Database;

              return (
                <SectionInfoCard
                  key={section.key}
                  title={section.label}
                  icon={SectionIcon}
                  badge={section.type === 'array' ? (
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider">
                      {section.value.length} {section.value.length === 1 ? 'Record' : 'Records'}
                    </span>
                  ) : null}
                >
                  {section.type === 'object' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                      {section.entries.map((f) => (
                        <FieldRow
                          key={f.key}
                          label={f.label}
                          value={f.formatted}
                          isBadge={f.isBoolean || f.key === 'status'}
                          mono={f.key.toLowerCase().includes('id') || f.key.toLowerCase().includes('code')}
                        />
                      ))}
                    </div>
                  ) : isWarehousesTable ? (
                    <div className="overflow-x-auto -mx-5 -my-5">
                      <table className="w-full text-left text-xs whitespace-nowrap">
                        <thead className="bg-zinc-50 dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-bold">
                          <tr>
                            <th className="px-5 py-3">Warehouse</th>
                            <th className="px-5 py-3">Location</th>
                            <th className="px-5 py-3 text-right">Quantity</th>
                            <th className="px-5 py-3 text-right">Available</th>
                            <th className="px-5 py-3 text-right">Reserved</th>
                            <th className="px-5 py-3 text-right">Stock Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                          {section.value.map((row, idx) => {
                            const inv = row?.inventory || {};
                            const locText = row?.location ? formatNestedObject(row.location) : '—';
                            return (
                              <tr key={row?.warehouseId || idx} className="hover:bg-zinc-50/70 dark:hover:bg-[#1D212C]/50">
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                                      {row?.warehouseName || '—'}
                                    </span>
                                    {row?.warehouseCode && (
                                      <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 bg-zinc-100 dark:bg-[#1D212C] text-zinc-600 dark:text-[#A0A6B5] border border-zinc-200/70 dark:border-[#2A2F3D] rounded">
                                        {row.warehouseCode}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-5 py-3.5 text-zinc-700 dark:text-[#A0A6B5]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <MapPin size={12} className="text-zinc-400 shrink-0" />
                                    {locText}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 text-right font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE] tabular-nums">
                                  {inv.quantity !== undefined && inv.quantity !== null ? Number(inv.quantity).toLocaleString() : '—'}
                                </td>
                                <td className="px-5 py-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-[#34C38F] tabular-nums">
                                  {inv.availableQuantity !== undefined && inv.availableQuantity !== null ? Number(inv.availableQuantity).toLocaleString() : '—'}
                                </td>
                                <td className="px-5 py-3.5 text-right font-mono text-zinc-600 dark:text-[#A0A6B5] tabular-nums">
                                  {inv.reservedQuantity !== undefined && inv.reservedQuantity !== null ? Number(inv.reservedQuantity).toLocaleString() : '—'}
                                </td>
                                <td className="px-5 py-3.5 text-right font-mono font-bold text-zinc-900 dark:text-[#E6E8EE] tabular-nums">
                                  {inv.stockValue !== undefined && inv.stockValue !== null ? formatValue('stockValue', Number(inv.stockValue)) : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="overflow-x-auto -mx-5 -my-5">
                      {(() => {
                        const cols = Array.from(
                          new Set(section.value.flatMap((row) => (row && typeof row === 'object' ? Object.keys(row) : [])))
                        ).filter((c) => c !== 'id' && !c.endsWith('Id'));
                        if (cols.length === 0) return null;
                        return (
                          <table className="w-full text-left text-xs whitespace-nowrap">
                            <thead className="bg-zinc-50 dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-bold">
                              <tr>
                                {cols.map((col) => (
                                  <th key={col} className="px-5 py-3">{formatKey(col)}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                              {section.value.map((row, idx) => (
                                <tr key={row?.id || idx} className="hover:bg-zinc-50/70 dark:hover:bg-[#1D212C]/50">
                                  {cols.map((col) => {
                                    const v = row?.[col];
                                    return (
                                      <td key={col} className="px-5 py-3.5 text-zinc-800 dark:text-[#E6E8EE]">
                                        {v !== null && v !== undefined && typeof v === 'object'
                                          ? formatNestedObject(v)
                                          : formatValue(col, v)}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      })()}
                    </div>
                  )}
                </SectionInfoCard>
              );
            })}

            {/* Card 6: System Identifiers & Cross-References */}
            {fieldGroups.systemIds.length > 0 && (
              <SectionInfoCard 
                title="System Identifiers & Cross-References" 
                icon={Cpu}
                badge={
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-[#6B7184] uppercase tracking-wider">
                      {fieldGroups.systemIds.length} Keys
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDeveloperIds((prev) => !prev)}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] text-zinc-600 dark:text-[#A0A6B5] hover:text-zinc-900 dark:hover:text-[#E6E8EE] transition-colors"
                    >
                      {showDeveloperIds ? 'Hide IDs' : 'Show IDs'}
                    </button>
                  </div>
                }
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fieldGroups.systemIds.map((item) => (
                    <div 
                      key={item.key} 
                      className="p-3 rounded-lg border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] mb-1">
                            {item.label}
                          </p>
                          <p className="text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE] truncate" title={item.friendlyName || String(item.value)}>
                            {item.friendlyName || '—'}
                          </p>
                        </div>
                        {!showDeveloperIds && item.value && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(String(item.value));
                              setCopiedIdKey(item.key);
                              setTimeout(() => setCopiedIdKey(null), 1800);
                            }}
                            className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-[#E6E8EE] rounded hover:bg-zinc-200/50 dark:hover:bg-[#2A2F3D] transition-colors shrink-0"
                            title={copiedIdKey === item.key ? 'Copied!' : `Copy ${item.label} (${item.value})`}
                          >
                            {copiedIdKey === item.key ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>
                      {showDeveloperIds && <CopyableIdBadge value={item.value} label={item.label} />}
                    </div>
                  ))}
                </div>
              </SectionInfoCard>
            )}

            {/* Card 7: Associated Items / Line Items Table (if present) */}
            {((data.items && Array.isArray(data.items) && data.items.length > 0) || 
              (data.lineItems && Array.isArray(data.lineItems) && data.lineItems.length > 0)) && (
              <SectionInfoCard 
                title="Associated Line Items" 
                icon={Boxes}
                badge={
                  <span className="text-xs font-bold bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] px-2.5 py-0.5 rounded-full border border-zinc-200 dark:border-[#2A2F3D]">
                    {(data.items || data.lineItems).length} Items
                  </span>
                }
              >
                <div className="overflow-x-auto rounded-none border border-zinc-200 dark:border-[#2A2F3D]">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-zinc-50/80 dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-bold">
                      <tr>
                        <th className="px-5 py-3.5">Item Description</th>
                        <th className="px-5 py-3.5 text-right">Quantity</th>
                        <th className="px-5 py-3.5 text-right">Unit Price</th>
                        <th className="px-5 py-3.5 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                      {(data.items || data.lineItems).map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/50 dark:hover:bg-[#222736] transition-colors">
                          <td className="px-5 py-3.5 font-semibold text-zinc-800 dark:text-[#E6E8EE]">
                            {item.productName || item.product?.productName || item.name || item.itemName || `Item ${idx + 1}`}
                          </td>
                          <td className="px-5 py-3.5 text-right text-zinc-700 dark:text-[#A0A6B5] font-medium">
                            {item.quantity || item.qty || item.requestedQuantity || item.transferredQuantity || 1}
                          </td>
                          <td className="px-5 py-3.5 text-right text-zinc-700 dark:text-[#A0A6B5]">
                            ₹{parseFloat(item.unitPrice || item.rate || item.price || item.unitCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold text-zinc-900 dark:text-[#E6E8EE]">
                            ₹{parseFloat(item.totalAmount || item.totalPrice || item.totalCost || item.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionInfoCard>
            )}
          </div>
        )}

        {/* ── TAB 2: AUDIT LOG & LIFECYCLE ── */}
        {activeTab === 'audit' && (
          <div className="space-y-0 animate-slide-up">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
              {/* Record History Card */}
              <SectionInfoCard title="Record Lifecycle & Authorship" icon={Shield}>
                <div className="space-y-3">
                  <div className="p-4 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-[#4C8DFF] flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-900/30">
                      <Clock size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Created Record</p>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-0.5">
                        {data.audit?.created?.by?.username || data.createdByUsername || data.createdBy || data.audit?.createdBy || data.metadata?.createdBy || 'System'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-0.5">
                        {(data.audit?.created?.at || data.createdAt || data.audit?.createdAt || data.metadata?.createdAt) ? formatValue('createdAt', data.audit?.created?.at || data.createdAt || data.audit?.createdAt || data.metadata?.createdAt) : 'Initial System Setup'}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40 flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-[#34C38F] flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/30">
                      <CheckCircle2 size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Last Modification</p>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-0.5">
                        {data.audit?.updated?.by?.username || data.updatedByUsername || data.updatedBy || data.audit?.updatedBy || data.metadata?.updatedBy || 'System'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] mt-0.5">
                        {(data.audit?.updated?.at || data.updatedAt || data.audit?.updatedAt || data.metadata?.updatedAt) ? formatValue('updatedAt', data.audit?.updated?.at || data.updatedAt || data.audit?.updatedAt || data.metadata?.updatedAt) : 'No subsequent modifications'}
                      </p>
                    </div>
                  </div>
                </div>
              </SectionInfoCard>

              {/* System State & Version Card */}
              <SectionInfoCard title="System Integrity & Version State" icon={Database}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Active Status</p>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1 flex items-center gap-1.5">
                      {!isDeleted ? (
                        <>
                          <CheckCircle2 size={15} className="text-emerald-500" /> Active
                        </>
                      ) : (
                        <>
                          <XCircle size={15} className="text-rose-500" /> Deleted
                        </>
                      )}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Is Deleted Flag</p>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1">
                      {isDeleted ? 'Yes' : 'No'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Record Version</p>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] font-mono mt-1">
                      {(data.version ?? data.metadata?.version) !== null && (data.version ?? data.metadata?.version) !== undefined ? `v${data.version ?? data.metadata?.version}` : 'v1.0'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-none border border-zinc-200/60 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184]">Entity Type</p>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-1 truncate">
                      {entityName}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-[#2A2F3D] flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] shrink-0">Primary Record ID</p>
                  <CopyableIdBadge value={data.id} label="Record ID" />
                </div>
              </SectionInfoCard>
            </div>
          </div>
        )}
      </PageContainer>
    </div>
  );
}
