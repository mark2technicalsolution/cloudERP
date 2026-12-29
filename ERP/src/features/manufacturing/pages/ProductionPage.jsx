import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Plus,
  Send,
  CheckCircle2,
  Layers,
  CheckCircle,
  Eye,
  ClipboardList,
  Factory,
  CheckSquare,
  Activity,
} from 'lucide-react';
import { useParams, useLocation } from 'react-router-dom';
import {
  useGetProductionSchedulesQuery,
  useCreateProductionScheduleMutation,
  useSubmitProductionOrderMutation,
  useReleaseProductionOrderMutation,
} from '../../../api/inventory';
import ProductionOrderFormModal from '../components/ProductionOrderFormModal';
import ProductionCompletionModal from '../components/ProductionCompletionModal';
import MaterialManagementModal from '../components/MaterialManagementModal';
import DataDetailsModal from '../../../components/common/DataDetailsModal';
import WorkflowActionButtons from '../../workflows/components/WorkflowActionButtons';
import PageHeader from '../../../components/common/PageHeader';
import ModuleTabs, { manufacturingTabs } from '../../../components/module-tabs';
import DataTable from '../../../components/data-table';
import AuditLogHover from '../../../components/common/AuditLogHover';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';
import useApiFilters from '../../../hooks/useApiFilters';
import FILTER_CONFIGS from '../../../constants/filterConfigs';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { exportRowsToCsv } from '../utils/manufacturingExport';
import { useKeyboardShortcuts } from '../../../context/ShortcutContext';

const STATUS_BADGE_MAP = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  RELEASED: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-[#4C8DFF] dark:border-blue-500/20',
  IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-[#4C8DFF] dark:border-blue-500/20',
  'IN PROGRESS': 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-[#4C8DFF] dark:border-blue-500/20',
  SUBMITTED: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-[#F5B544] dark:border-amber-500/20',
  PENDING_APPROVAL: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-[#F5B544] dark:border-amber-500/20',
  PAUSED: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-[#F5B544] dark:border-amber-500/20',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-[#F0616D] dark:border-red-500/20',
  REJECTED: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-[#F0616D] dark:border-red-500/20',
};

const renderStatusBadge = (status) => {
  const s = (status || 'DRAFT').toUpperCase();
  const cls =
    STATUS_BADGE_MAP[s] ||
    'bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-[#1D212C] dark:text-[#A0A6B5] dark:border-[#2A2F3D]';
  return (
    <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${cls}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export default function ProductionPage() {
  const { pathname } = useLocation();
  const exportRef = useRef(null);
  const prodPageShortcuts = useMemo(() => ({
    EXPORT_CURRENT: () => exportRef.current?.(),
    PRINT_CURRENT: () => window.print(),
  }), []);
  useKeyboardShortcuts(prodPageShortcuts);
  useEffect(() => {
    exportRef.current = handleExport;
  });
  const companyId =
    useParams().companyId ||
    JSON.parse(localStorage.getItem('selected_company'))?.id ||
    JSON.parse(localStorage.getItem('auth_user'))?.companyCode;

  const viewMeta = pathname.includes('/manufacturing/consumption')
    ? {
        title: 'Material Consumption',
        subtitle: 'Issue raw materials and track consumption against production orders',
        icon: Layers,
      }
    : pathname.includes('/manufacturing/work-centers')
    ? {
        title: 'Work Centers',
        subtitle: 'Monitor active shop-floor production lines and order execution',
        icon: Factory,
      }
    : pathname.includes('/manufacturing/job-cards')
    ? {
        title: 'Job Cards',
        subtitle: 'Track operation-level tasks and completion across production orders',
        icon: CheckSquare,
      }
    : pathname.includes('/manufacturing/wip')
    ? {
        title: 'WIP Tracking',
        subtitle: 'Monitor work-in-progress production orders, output quantities, and yields',
        icon: Activity,
      }
    : {
        title: 'Production Orders',
        subtitle: 'Manage and track active manufacturing orders',
        icon: ClipboardList,
      };

  const {
    filterBarProps,
    paginationProps,
    sortBy,
    sortOrder,
    filters,
    page,
    pageSize,
    handleColumnSort,
  } = useApiFilters(FILTER_CONFIGS.productionOrders, { defaultPageSize: 10, defaultSortBy: 'id-desc' });

  const search = filterBarProps.searchTerm || '';
  const statusFilter = filters.status || '';

  const dispatch = useAppDispatch();

  const { data: orders = [], isLoading, isFetching, refetch } = useGetProductionSchedulesQuery(companyId);
  const [createProductionSchedule] = useCreateProductionScheduleMutation();
  const [submitProductionOrder] = useSubmitProductionOrderMutation();
  const [releaseProductionOrder] = useReleaseProductionOrderMutation();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState(null);
  const [completingOrder, setCompletingOrder] = useState(null);
  const [materialOrder, setMaterialOrder] = useState(null);
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState([
    'productionOrderNo',
    'product',
    'plannedStartDate',
    'plannedEndDate',
    'progress',
    'status',
  ]);

  const handleCreateOrder = async (payload) => {
    try {
      await createProductionSchedule(payload).unwrap();
      setIsFormOpen(false);
      dispatch(addAlert({ type: 'success', message: 'Production order created successfully' }));
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to create production order';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const handleSubmitForApproval = async (id) => {
    try {
      await submitProductionOrder({ id }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Order submitted for approval' }));
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to submit order';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const handleReleaseOrder = async (id) => {
    try {
      await releaseProductionOrder(id).unwrap();
      dispatch(addAlert({ type: 'success', message: 'Production order released to shop floor' }));
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to release order';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const prodName = (o.bom?.name || o.product || '').toLowerCase();
      const orderNo = (o.productionOrderNo || o.id || '').toLowerCase();
      const matchesSearch =
        !search || prodName.includes(search.toLowerCase()) || orderNo.includes(search.toLowerCase());
      const matchesStatus = statusFilter
        ? String(o.status || '').toUpperCase() === statusFilter.toUpperCase()
        : true;
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const getVal = (item, field) => {
        if (field === 'product') return item.bom?.name || item.product || '';
        if (field === 'plannedStartDate' || field === 'startDate') {
          return item.plannedStartDate || item.startDate || '';
        }
        if (field === 'status') return item.status || '';
        return item.productionOrderNo || item.id || '';
      };
      const valA = getVal(a, sortBy);
      const valB = getVal(b, sortBy);
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filtered, sortBy, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / (pageSize || 10)));
  const paginated = sorted.slice(page * pageSize, (page + 1) * pageSize);

  const columns = [
    {
      key: 'productionOrderNo',
      label: 'Order ID',
      sortable: true,
      render: (_, o) => (
        <span className="font-mono text-xs font-semibold text-primary dark:text-blue-400">
          {o?.productionOrderNo || o?.id}
        </span>
      ),
    },
    {
      key: 'product',
      label: 'Product / BOM',
      sortable: true,
      render: (_, o) => (
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {o?.bom?.name || o?.product || 'Standard Assembly'}
        </span>
      ),
    },
    {
      key: 'plannedStartDate',
      label: 'Start Date',
      sortable: true,
      render: (_, o) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {o?.plannedStartDate || o?.startDate || '—'}
        </span>
      ),
    },
    {
      key: 'plannedEndDate',
      label: 'Est. Completion',
      render: (_, o) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {o?.plannedEndDate || o?.estCompletion || '—'}
        </span>
      ),
    },
    {
      key: 'progress',
      label: 'Progress (Qty)',
      render: (_, o) => {
        const produced = o?.producedQuantity !== undefined ? Number(o.producedQuantity) : Number(o?.produced) || 0;
        const planned = o?.plannedQuantity !== undefined ? Number(o.plannedQuantity) : Number(o?.targetQty) || 0;
        const progress = planned > 0 ? Math.min(Math.round((produced / planned) * 100), 100) : 0;
        return (
          <div className="flex flex-col gap-1 w-full max-w-[120px]">
            <div className="flex justify-between text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
              <span>{produced} / {planned}</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${progress === 100 ? 'bg-emerald-500' : 'bg-primary'}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (_, o) => renderStatusBadge(o?.status),
    },
  ];

  const getRowActions = (o) => [
    ...(o.status === 'DRAFT'
      ? [
          {
            key: 'submit',
            label: 'Submit for Approval',
            tooltip: 'Submit for Approval',
            icon: <Send size={14} />,
            onClick: () => handleSubmitForApproval(o.id),
            className: 'text-primary hover:text-primary-dark',
          },
        ]
      : []),
    ...(o.status === 'APPROVED'
      ? [
          {
            key: 'release',
            label: 'Release to Production',
            tooltip: 'Release to Production',
            icon: <CheckCircle2 size={14} />,
            onClick: () => handleReleaseOrder(o.id),
            className: 'text-emerald-600 hover:text-emerald-700',
          },
        ]
      : []),
    ...(o.status === 'RELEASED' || o.status === 'IN_PROGRESS' || o.status === 'In Progress'
      ? [
          {
            key: 'materials',
            label: 'Manage Materials',
            tooltip: 'Manage Materials & Reservations',
            icon: <Layers size={14} />,
            onClick: () => setMaterialOrder(o),
            className: 'text-blue-600 hover:text-blue-700',
          },
          {
            key: 'complete',
            label: 'Record Completion',
            tooltip: 'Record Production Completion',
            icon: <CheckCircle size={14} />,
            onClick: () => setCompletingOrder(o),
            className: 'text-emerald-600 hover:text-emerald-700',
          },
        ]
      : []),
    {
      key: 'view',
      label: 'View Details',
      tooltip: 'View Production Order Details',
      icon: <Eye size={14} />,
      onClick: () => setViewingOrder(o),
      className: 'text-zinc-700 dark:text-zinc-300',
    },
    {
      key: 'audit',
      component: ({ row }) => <AuditLogHover audit={row.audit} />,
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'production-orders.csv',
      ['Order ID', 'Product / BOM', 'Start Date', 'Est. Completion', 'Produced Qty', 'Planned Qty', 'Status'],
      sorted.map((o) => [
        o.productionOrderNo || o.id,
        o.bom?.name || o.product || 'Standard Assembly',
        o.plannedStartDate || o.startDate || '',
        o.plannedEndDate || o.estCompletion || '',
        o.producedQuantity ?? o.produced ?? 0,
        o.plannedQuantity ?? o.targetQty ?? 0,
        o.status || 'DRAFT',
      ])
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)] animate-in fade-in min-w-0 min-h-0">
      <PageHeader title={viewMeta.title} description={viewMeta.subtitle} icon={viewMeta.icon}>
        <button onClick={() => setIsFormOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> <span>Create Order</span>
        </button>
      </PageHeader>

      <ModuleTabs tabs={manufacturingTabs} />

 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          permissionFeature="MANUFACTURING"
          selectable
          rowKey="id"
          selectedRows={selectedOrders}
          onSelectionChange={setSelectedOrders}
          columns={columns}
          data={paginated}
          loading={isLoading}
          isRefreshing={isFetching}
          searchable
          searchValue={search}
          searchPlaceholder={`Search ${viewMeta.title}...`}
          onSearchChange={(val) => filterBarProps.onSearchChange(val)}
          filters={[
            {
              key: 'status',
              label: 'Status',
              type: 'select',
              options: [
                { label: 'Draft', value: 'DRAFT' },
                { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
                { label: 'Approved', value: 'APPROVED' },
                { label: 'Released', value: 'RELEASED' },
                { label: 'In Progress', value: 'IN_PROGRESS' },
                { label: 'Completed', value: 'COMPLETED' },
                { label: 'Cancelled', value: 'CANCELLED' },
              ],
            },
          ]}
          filterValues={{ status: statusFilter }}
          onFilterChange={(key, val) => filterBarProps.onFilterChange(key, val)}
          onReset={() => {
            filterBarProps.onClearAll();
            setSelectedOrders([]);
          }}
          onRefresh={refetch}
          onExport={handleExport}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}
          sort={{ key: sortBy, direction: sortOrder }}
          onSortChange={({ key }) => handleColumnSort(key)}
          rowActions={getRowActions}
          pagination={{
            page: paginationProps.page,
            pageSize: paginationProps.pageSize,
            totalPages,
            totalElements: sorted.length,
          }}
          pageIndexBase={0}
          onPageChange={paginationProps.onPageChange}
          onPageSizeChange={paginationProps.onPageSizeChange}
          itemName="production orders"
          emptyMessage={`No ${viewMeta.title.toLowerCase()} found`}
          emptyDescription="Try adjusting your filters or create a new production order."
        />
      </div>

      <ProductionOrderFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleCreateOrder}
      />

      <ProductionCompletionModal
        isOpen={!!completingOrder}
        order={completingOrder}
        onClose={() => setCompletingOrder(null)}
        onSuccess={() => refetch()}
      />

      <MaterialManagementModal
        isOpen={!!materialOrder}
        order={materialOrder}
        onClose={() => setMaterialOrder(null)}
        onMaterialConsumed={() => refetch()}
      />

      <DataDetailsModal
        isOpen={!!viewingOrder}
        onClose={() => setViewingOrder(null)}
        data={
          viewingOrder
            ? {
                'Order ID': viewingOrder.productionOrderNo || viewingOrder.id,
                'BOM Name': viewingOrder.bom?.name || viewingOrder.product || 'Standard Assembly',
                Status: viewingOrder.status,
                'Planned Quantity': viewingOrder.plannedQuantity,
                'Produced Quantity': viewingOrder.producedQuantity,
                'Scrap Quantity': viewingOrder.scrapQuantity,
                'Start Date': viewingOrder.plannedStartDate || viewingOrder.startDate || '-',
                'End Date': viewingOrder.plannedEndDate || viewingOrder.estCompletion || '-',
                Priority: viewingOrder.priority || 'MEDIUM',
                Notes: viewingOrder.notes || 'None',
                'Created By': resolveAuditActor(viewingOrder, 'created', 'System'),
                'Created At': resolveAuditTimestamp(viewingOrder, 'created', '—'),
                'Updated By': resolveAuditActor(viewingOrder, 'updated', 'System'),
                'Updated At': resolveAuditTimestamp(viewingOrder, 'updated', '—'),
              }
            : {}
        }
        title="Production Order Details"
        actions={
          viewingOrder && (
            <WorkflowActionButtons
              module="MANUFACTURING"
              documentType="PRODUCTION_ORDER"
              documentId={viewingOrder.id}
              documentStatus={viewingOrder.status}
              onActionComplete={() => {
                refetch?.();
                setViewingOrder(null);
              }}
            />
          )
        }
      />
    </div>
  );
}
