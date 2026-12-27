import React, { useState, useMemo, useRef, useEffect } from 'react';
import { FileText, Plus, Send, Eye, Edit, Trash2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import {
  useGetBomsQuery,
  useCreateBomMutation,
  useUpdateBomMutation,
  useDeleteBomMutation,
  useSubmitBomMutation,
} from '../../../api/inventory/manufacturing.api';
import BomFormModal from '../components/BomFormModal';
import BomDetailsModal from '../components/BomDetailsModal';
import PageHeader from '../../../components/common/PageHeader';
import ModuleTabs, { manufacturingTabs } from '../../../components/module-tabs';
import DataTable from '../../../components/data-table';
import AuditLogHover from '../../../components/common/AuditLogHover';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { confirmDialog } from '../../../utils/confirmDialog';
import { exportRowsToCsv } from '../utils/manufacturingExport';
import { useKeyboardShortcuts } from '../../../context/ShortcutContext';

const renderBomStatusBadge = (status) => {
  const s = (status || 'DRAFT').toUpperCase();
  const cls =
    s === 'ACTIVE' || s === 'APPROVED'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
      : s === 'PENDING_APPROVAL'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-[#F5B544] dark:border-amber-500/20'
      : s === 'OBSOLETE' || s === 'REJECTED'
      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-[#F0616D] dark:border-red-500/20'
      : 'bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-[#1D212C] dark:text-[#A0A6B5] dark:border-[#2A2F3D]';
  return (
    <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${cls}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export default function BomPage() {
  const dispatch = useAppDispatch();
  const companyId = useParams().companyId || JSON.parse(localStorage.getItem('selected_company'))?.id;

  const { data: boms = [], isLoading, isFetching, refetch } = useGetBomsQuery(companyId);
  const exportRef = useRef(null);
  const bomPageShortcuts = useMemo(() => ({
    EXPORT_CURRENT: () => exportRef.current?.(),
    PRINT_CURRENT: () => window.print(),
  }), []);
  useKeyboardShortcuts(bomPageShortcuts);
  useEffect(() => {
    exportRef.current = handleExport;
  });
  const [createBom] = useCreateBomMutation();
  const [updateBom] = useUpdateBomMutation();
  const [deleteBom] = useDeleteBomMutation();
  const [submitBom] = useSubmitBomMutation();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState({ key: 'bomNumber', direction: 'asc' });
  const [selectedBoms, setSelectedBoms] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState([
    'bomNumber',
    'name',
    'productName',
    'bomType',
    'revision',
    'status',
  ]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBom, setEditingBom] = useState(null);
  const [viewingBom, setViewingBom] = useState(null);

  const handleCreateOrUpdate = async (payload) => {
    try {
      if (editingBom) {
        await updateBom({ id: editingBom.id, ...payload }).unwrap();
        dispatch(addAlert({ type: 'success', message: 'Bill of Materials updated successfully!' }));
      } else {
        await createBom(payload).unwrap();
        dispatch(addAlert({ type: 'success', message: 'Bill of Materials created successfully!' }));
      }
      setIsFormOpen(false);
      setEditingBom(null);
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to save Bill of Materials';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog({ message: 'Are you sure you want to delete this Bill of Materials?' }))) return;
    try {
      await deleteBom(id).unwrap();
      dispatch(addAlert({ type: 'success', message: 'BOM deleted successfully' }));
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to delete BOM';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const handleSubmitApproval = async (id) => {
    try {
      await submitBom({ id }).unwrap();
      dispatch(addAlert({ type: 'success', message: 'BOM submitted for approval' }));
      refetch();
    } catch (err) {
      const errMsg = err?.data?.message || err?.error || 'Failed to submit BOM for approval';
      dispatch(addAlert({ type: 'error', message: errMsg }));
    }
  };

  const filteredBoms = useMemo(() => {
    return boms.filter((b) => {
      const matchesSearch =
        !searchTerm ||
        (b.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.bomNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.productName || b.product || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter ? b.status === statusFilter : true;
      return matchesSearch && matchesStatus;
    });
  }, [boms, searchTerm, statusFilter]);

  const sortedBoms = useMemo(() => {
    return [...filteredBoms].sort((a, b) => {
      const getVal = (item) => {
        if (sort.key === 'name') return item.name || '';
        if (sort.key === 'productName') return item.productName || item.product || '';
        if (sort.key === 'status') return item.status || '';
        return item.bomNumber || item.id || '';
      };
      const valA = getVal(a);
      const valB = getVal(b);
      if (valA < valB) return sort.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sort.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredBoms, sort]);

  const totalPages = Math.max(1, Math.ceil(sortedBoms.length / pageSize));
  const paginatedBoms = sortedBoms.slice(page * pageSize, (page + 1) * pageSize);

  const columns = [
    {
      key: 'bomNumber',
      label: 'BOM Number',
      sortable: true,
      render: (_, bom) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-primary dark:text-blue-400">
            {bom?.bomNumber || bom?.id}
          </span>
          {bom?.isDefault && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded border border-blue-200/60">
              Default
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'name',
      label: 'BOM Name',
      sortable: true,
      render: (_, bom) => <span className="font-semibold text-zinc-900 dark:text-white">{bom?.name}</span>,
    },
    {
      key: 'productName',
      label: 'Finished Product',
      sortable: true,
      render: (_, bom) => (
        <span className="text-zinc-700 dark:text-zinc-300">
          {bom?.productName || bom?.product || 'Standard Product'}
        </span>
      ),
    },
    {
      key: 'bomType',
      label: 'Type',
      render: (_, bom) => <span className="text-zinc-500 dark:text-zinc-400">{bom?.bomType || bom?.type || 'STANDARD'}</span>,
    },
    {
      key: 'revision',
      label: 'Revision',
      render: (_, bom) => <span className="font-mono text-xs text-zinc-500">Rev {bom?.revision || 1}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (_, bom) => renderBomStatusBadge(bom?.status),
    },
  ];

  const getRowActions = (bom) => [
    ...(bom.status === 'DRAFT'
      ? [
          {
            key: 'submit',
            label: 'Submit for Approval',
            tooltip: 'Submit for Approval',
            icon: <Send size={14} />,
            onClick: () => handleSubmitApproval(bom.id),
            className: 'text-primary hover:text-primary-dark',
          },
        ]
      : []),
    {
      key: 'view',
      label: 'View Details',
      tooltip: 'View BOM Details',
      icon: <Eye size={14} />,
      onClick: () => setViewingBom(bom),
      className: 'text-zinc-700 dark:text-zinc-300',
    },
    {
      key: 'audit',
      component: ({ row }) => <AuditLogHover audit={row.audit} />,
    },
    {
      key: 'edit',
      label: 'Edit BOM',
      tooltip: 'Edit BOM',
      icon: <Edit size={14} />,
      onClick: () => {
        setEditingBom(bom);
        setIsFormOpen(true);
      },
      className: 'text-zinc-700 dark:text-zinc-300',
    },
    {
      key: 'delete',
      label: 'Delete BOM',
      tooltip: 'Delete BOM',
      icon: <Trash2 size={14} />,
      danger: true,
      onClick: () => handleDelete(bom.id),
      className: 'text-red-600 hover:text-red-700',
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'bills-of-materials.csv',
      ['BOM Number', 'BOM Name', 'Finished Product', 'Type', 'Revision', 'Status'],
      sortedBoms.map((b) => [
        b.bomNumber || b.id,
        b.name,
        b.productName || b.product || 'Standard Product',
        b.bomType || b.type || 'STANDARD',
        `Rev ${b.revision || 1}`,
        b.status || 'DRAFT',
      ])
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)] animate-in fade-in min-w-0 min-h-0">
      <PageHeader
        title="Bills of Materials (BOM)"
        description="Manage multi-level engineering recipes, component line items, and production revisions"
        icon={FileText}
      >
        <button
          type="button"
          onClick={() => {
            setEditingBom(null);
            setIsFormOpen(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={16} />
          <span>New BOM</span>
        </button>
      </PageHeader>

      <ModuleTabs tabs={manufacturingTabs} />

 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          permissionFeature="MANUFACTURING"
          selectable
          rowKey="id"
          selectedRows={selectedBoms}
          onSelectionChange={setSelectedBoms}
          columns={columns}
          data={paginatedBoms}
          loading={isLoading}
          isRefreshing={isFetching}
          searchable
          searchValue={searchTerm}
          searchPlaceholder="Search by BOM number, name or product..."
          onSearchChange={(val) => {
            setSearchTerm(val);
            setPage(0);
          }}
          filters={[
            {
              key: 'status',
              label: 'Status',
              type: 'select',
              options: [
                { label: 'Draft', value: 'DRAFT' },
                { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
                { label: 'Approved', value: 'APPROVED' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Obsolete', value: 'OBSOLETE' },
              ],
            },
          ]}
          filterValues={{ status: statusFilter }}
          onFilterChange={(key, val) => {
            if (key === 'status') {
              setStatusFilter(val);
              setPage(0);
            }
          }}
          onReset={() => {
            setSearchTerm('');
            setStatusFilter('');
            setPage(0);
            setSelectedBoms([]);
          }}
          onRefresh={refetch}
          onExport={handleExport}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}
          sort={sort}
          onSortChange={({ key }) =>
            setSort((prev) => ({
              key,
              direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
            }))
          }
          rowActions={getRowActions}
          pagination={{
            page,
            pageSize,
            totalPages,
            totalElements: sortedBoms.length,
          }}
          pageIndexBase={0}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(0);
          }}
          itemName="BOMs"
          emptyMessage="No Bills of Materials found"
          emptyDescription="Create your first recipe to start manufacturing production."
        />
      </div>

      <BomFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingBom(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialBom={editingBom}
      />

      <BomDetailsModal
        isOpen={!!viewingBom}
        onClose={() => setViewingBom(null)}
        bom={viewingBom}
      />
    </div>
  );
}
