import { formatCurrency, formatAmount } from '../../../utils/formatters.js';
import { loadedSelection, downloadLoaded } from '../loadedExport.js';
import React, { useState, useMemo } from 'react';
import { 
  Plus, Edit2, Eye, Activity
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import useUrlFilters from '../../../hooks/useUrlFilters';
import { extractPaginationMeta } from '../../../utils/paginationHelper';
import RequirePermission from '../../../components/common/RequirePermission';
import StockAdjustmentFormModal from '../components/StockAdjustmentFormModal';
import { businessDate, selectBusinessZone } from '../../../utils/businessDate';
import { useRoutePath } from '../../../hooks/useRoutePath';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/data-table';
import ExportModal from '../../../components/common/ExportModal';
import Modal from '../../../components/common/Modal';
import InventoryStockForm from '../components/InventoryStockForm';
import { 
  useInventoryStockList, 
  useOpeningStockCreate
} from '../../../api/inventory';

const DEFAULT_COLUMNS = [
  'productId',
  'warehouseId',
  'locationId',
  'quantity',
  'reservedQuantity',
  'availableQuantity',
  'averageCost',
  'stockValue',
  'lastMovementAt'
];

export default function StockTracking() {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const zone = useAppSelector(selectBusinessZone);
  const { buildPath } = useRoutePath();
  const [adjustment, setAdjustment] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState(DEFAULT_COLUMNS);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    page, setPage, setPageSize, apiParams,
    sortBy, sortOrder, handleColumnSort,
    filters, setFilter, resetFilters
  } = useUrlFilters({ defaultPageSize: 10 });

  const queryFilters = useMemo(() => {
    const q = {};
    if (filters.searchKey && filters.searchKey.trim()) q.productName = filters.searchKey.trim();
    if (filters.warehouseId && filters.warehouseId.trim()) q.warehouseId = filters.warehouseId.trim();
    if (filters.locationId && filters.locationId.trim()) q.locationId = filters.locationId.trim();
    if (filters.batchId && filters.batchId.trim()) q.batchId = filters.batchId.trim();
    
    if (filters.minQuantity !== undefined && filters.minQuantity !== '') {
      q.minQuantity = Number(filters.minQuantity);
    }
    if (filters.maxQuantity !== undefined && filters.maxQuantity !== '') {
      q.maxQuantity = Number(filters.maxQuantity);
    }
    return q;
  }, [filters]);

  const finalParams = useMemo(() => ({
    ...queryFilters
  }), [queryFilters]);

  const pageable = useMemo(() => ({
    page,
    size: apiParams.size || 10,
    sort: apiParams.sort || undefined
  }), [page, apiParams.size, apiParams.sort]);

  const { inventoryStocks: stocks, pagination: pageInfo, isLoading, isFetching, refetch } = useInventoryStockList(
    finalParams,
    pageable,
    { keepPreviousData: true }
  );
  const exportRows = loadedSelection(stocks || [], selectedRows);

  const createMutation = useOpeningStockCreate();

  const handleReset = () => {
    resetFilters();
    setPage(0);
    setSelectedRows([]);
  };

  const handleFormSubmit = async (payload) => {
    try {
      const openingStockPayload = {
        openingStockNo: `OS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        openingDate: businessDate(zone),
        warehouseId: payload.warehouseId,
        lines: [
          {
            warehouseLocationId: payload.locationId,
            productId: payload.productId,
            batchId: payload.batchId || null,
            serialId: payload.serialId,
            quantity: payload.quantity,
            unitCost: payload.averageCost,
            totalValue: payload.stockValue,
            uomId: payload.uomId
          }
        ],
        remarks: 'Initial stock entry via manual addition',
      };
      await createMutation.mutateAsync(openingStockPayload);
      dispatch(addAlert({ type: 'success', message: 'Stock initialized successfully' }));
      setIsFormOpen(false);
      refetch();
    } catch (error) {
      dispatch(addAlert({ type: 'error', message: error?.response?.data?.message || 'Failed to save stock record' }));
    }
  };

  const handleCreate = (prefillData = null) => {
    if (prefillData && prefillData.nativeEvent) {
      prefillData = null;
    }
    setSelectedStock(prefillData);
    setIsFormOpen(true);
  };

  React.useEffect(() => {
    if (location.state?.openAddStock) {
      handleCreate({ productId: location.state.prefillProductId });
      navigate('.', { replace: true, state: {} });
    }
  }, [location.state]);

  const columns = useMemo(() => [
    {
      id: 'productId',
      label: 'Product',
      sortable: true,
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="font-semibold text-zinc-900">{row.productName || row.productId || '-'}</span>
          {row.productCode && <span className="text-zinc-500 text-xs font-mono">{row.productCode}</span>}
        </div>
      )
    },
    {
      id: 'warehouseId',
      label: 'Warehouse',
      sortable: true,
      render: (val, row) => (
        <span className="text-zinc-800 font-medium">{row.warehouseName || row.warehouseId || '-'}</span>
      )
    },
    {
      id: 'locationId',
      label: 'Location',
      sortable: true,
      render: (val, row) => (
        <span className="text-zinc-700">{row.locationName || row.locationId || '-'}</span>
      )
    },
    {
      id: 'quantity',
      label: 'Quantity',
      sortable: true,
      align: 'right',
      render: (val, row) => (
        <span className="font-medium transaction-amount">
          {formatAmount(row.quantity, 0, 3)}
        </span>
      )
    },
    {
      id: 'reservedQuantity',
      label: 'Reserved',
      sortable: true,
      align: 'right',
      render: (val, row) => (
        <span className="font-medium transaction-amount">
          {formatAmount(row.reservedQuantity, 0, 3)}
        </span>
      )
    },
    {
      id: 'availableQuantity',
      label: 'Available',
      sortable: true,
      align: 'right',
      render: (val, row) => (
        <span className="font-bold transaction-amount">
          {formatAmount(row.availableQuantity, 0, 3)}
        </span>
      )
    },
    {
      id: 'averageCost',
      label: 'Avg. Cost',
      sortable: true,
      align: 'right',
      render: (val, row) => (
        <span className="font-medium transaction-amount">
          {formatCurrency(row.averageCost)}
        </span>
      )
    },
    {
      id: 'stockValue',
      label: 'Stock Value',
      sortable: true,
      align: 'right',
      render: (val, row) => (
        <span className="font-medium transaction-amount">
          {formatCurrency(row.stockValue)}
        </span>
      )
    },
    {
      id: 'lastMovementAt',
      label: 'Last Movement',
      sortable: true,
      render: (val, row) => (
        <span className="text-zinc-600 text-xs">
          {row.lastMovementAt ? new Date(row.lastMovementAt).toLocaleString() : '-'}
        </span>
      )
    }
  ], []);

  const basicFilters = useMemo(() => [
    {
      id: 'warehouseId',
      label: 'Warehouse',
      type: 'text',
      placeholder: 'Warehouse',
      className: 'min-w-0'
    },
    {
      id: 'locationId',
      label: 'Location',
      type: 'text',
      placeholder: 'Location',
      className: 'min-w-0'
    },
    {
      id: 'minQuantity',
      label: 'Min Quantity',
      type: 'number',
      placeholder: 'Min Qty',
      className: 'min-w-0'
    },
    {
      id: 'maxQuantity',
      label: 'Max Quantity',
      type: 'number',
      placeholder: 'Max Qty',
      className: 'min-w-0'
    }
  ], []);

  const advancedFilters = useMemo(() => [
    {
      title: 'Batch & Tracking',
      fields: [
        { id: 'batchId', label: 'Batch ID', placeholder: 'e.g. BATCH-001' }
      ]
    }
  ], []);

  const rowActions = useMemo(() => [
    {
      key: 'view',
      label: 'View Details',
      icon: Eye,
      onClick: (row) => setExpandedRowId(expandedRowId === row.id ? null : row.id),
      tooltip: 'View Details',
      className: 'hover:text-blue-600 hover:bg-blue-50'
    },
    {
      key: 'edit',
      label: 'Stock Adjustment',
      icon: Edit2,
      permission: { module: 'STOCK_ADJUSTMENTS', action: 'CREATE' },
      onClick: setAdjustment,
      tooltip: 'Stock Adjustment',
      className: 'hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]'
    }
  ], [expandedRowId]);

  const renderExpandedRow = (stock) => (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Product Name</span>
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{stock.productName || stock.productId || '-'}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Warehouse</span>
        <p className="text-sm font-semibold text-[var(--color-text-primary)]">{stock.warehouseName || stock.warehouseId || '-'}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Location</span>
        <p className="text-sm font-medium text-[var(--color-text-primary)]">{stock.locationName || stock.locationId || '-'}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Available Qty</span>
        <p className="text-sm font-bold transaction-amount">{formatAmount(stock.availableQuantity, 0, 3)}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Reserved Qty</span>
        <p className="text-sm font-medium transaction-amount">{formatAmount(stock.reservedQuantity, 0, 3)}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Total Qty</span>
        <p className="text-sm font-medium transaction-amount">{formatAmount(stock.quantity, 0, 3)}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Avg Cost</span>
        <p className="text-sm font-medium transaction-amount">{formatCurrency(stock.averageCost)}</p>
      </div>
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Stock Value</span>
        <p className="text-sm font-bold transaction-amount">{formatCurrency(stock.stockValue)}</p>
      </div>
      {stock.batchNo && (
        <div className="space-y-1">
          <span className="transaction-label font-bold uppercase tracking-wide">Batch No</span>
          <p className="text-sm font-medium transaction-amount">{stock.batchNo}</p>
        </div>
      )}
      <div className="space-y-1">
        <span className="transaction-label font-bold uppercase tracking-wide">Last Movement</span>
        <p className="text-sm font-medium text-[var(--color-text-primary)]">{stock.lastMovementAt ? new Date(stock.lastMovementAt).toLocaleString() : '-'}</p>
      </div>
    </div>
  );

  return (
    <div className="transaction-view flex flex-col h-full bg-[var(--color-bg-base)] min-w-0 min-h-0">
      <PageHeader
        title="Current Stock"
        description="Manage products, warehouse locations, quantities, costs, and stock values"
        icon={Activity}
      >
        <RequirePermission module="STOCK" action="CREATE">
          <button onClick={handleCreate} className="btn-primary flex items-center gap-2">
            <Plus size={16} />
            <span>Add Stock</span>
          </button>
        </RequirePermission>
      </PageHeader>

      {/* Main Content Area */}
 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          columns={columns}
          data={stocks || []}
          rowKey="id"
          loading={isLoading}
          isRefreshing={isFetching}

          // Search
          searchable
          searchValue={filters.searchKey || ''}
          searchPlaceholder="Product name..."
          onSearchChange={(val) => setFilter('searchKey', val)}

          // Basic Filters
          filters={basicFilters}
          filterValues={filters}
          onFilterChange={setFilter}

          // Advanced Filters
          advancedFilters={advancedFilters}

          // Reset & Refresh & Export
          onReset={handleReset}
          onRefresh={refetch}
          onExport={() => setIsExportModalOpen(true)}

          // Column Visibility
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}

          // Sorting
          sort={{ key: sortBy, direction: sortOrder }}
          onSortChange={({ key }) => handleColumnSort(key)}

          // Row Actions
          rowActions={rowActions}

          // Expandable Sub-rows
          expandedRowId={expandedRowId}
          onToggleExpand={(id) => setExpandedRowId(expandedRowId === id ? null : id)}
          renderExpandedRow={renderExpandedRow}

          // Pagination
          pagination={{
            page,
            pageSize: apiParams.size || 10,
            ...extractPaginationMeta(pageInfo, stocks?.length || 0, apiParams.size || 10)
          }}
          pageIndexBase={0}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemName="stock items"

          // Empty State
          emptyMessage="No stock records found"
          emptyDescription="Try adjusting your search keywords or filter criteria."
        />
      </div>

      {adjustment && (
        <StockAdjustmentFormModal
          isOpen
          stock={adjustment}
          onClose={() => setAdjustment(null)}
          onSuccess={saved => {
            setAdjustment(null);
            const status = saved?.status || 'Awaiting status';
            dispatch(addAlert({ type: 'success', message: 'Adjustment created · ' + status }));
            const id = saved?.id || saved?.stockAdjustmentId;
            navigate(buildPath('/inventory/stock-adjustments' + (id ? '/' + id : '')));
          }}
        />
      )}

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title="Add Stock"
        maxWidth="max-w-2xl"
      >
        <InventoryStockForm
          initialData={selectedStock}
          onSubmit={handleFormSubmit}
          onCancel={() => setIsFormOpen(false)}
          isLoading={createMutation.isLoading}
        />
      </Modal>

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        reportName="inventorystock-export"
        hideDateRange={true}
        loadedCount={exportRows.length}
        selectedCount={selectedRows.length}
        onExportCustom={() => downloadLoaded(exportRows, true)}
      />
    </div>
  );
}
