import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, History } from 'lucide-react';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import DataTable from '../../../components/data-table';
import { extractPaginationMeta } from '../../../utils/paginationHelper';
import ConfirmModal from '../../../components/common/ConfirmModal';
import { Button } from '../../../components/common';
import HrCrudModal, { extractHrApiError } from './HrCrudModal';
import HrAuditDrawer from './HrAuditDrawer';

export default function HrResourceTab({
  title,
  entityName,
  companyId,
  useListQuery,
  useCreateMutation,
  useUpdateMutation,
  useDeleteMutation,
  columns = [],
  fields = [],
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  isRowLocked,
  extraRowActions = [],
  searchPlaceholder = 'Search...',
  getRowLabel = (row) => row?.name || row?.title || row?.code || row?.id,
  onRowClick,
  renderExpandedRow,
  createSignal,
  showToolbarCreate,
  transformRows,
}) {
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(1);
  const [auditRow, setAuditRow] = useState(null);
  const [size, setSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [deletingRow, setDeletingRow] = useState(null);
  const prevSignalRef = useRef(createSignal);

  useEffect(() => {
    if (createSignal !== undefined && createSignal !== prevSignalRef.current) {
      prevSignalRef.current = createSignal;
      if (createSignal > 0) {
        setEditingRow(null);
        setIsModalOpen(true);
      }
    }
  }, [createSignal]);

  const shouldShowToolbarCreate = showToolbarCreate !== undefined
    ? showToolbarCreate
    : createSignal === undefined;

  const { data: listRes, isLoading, isFetching, refetch } = useListQuery({
    companyId,
    page,
    size,
  });

  const [createItem, { isLoading: isCreating }] = useCreateMutation ? useCreateMutation() : [null, { isLoading: false }];
  const [updateItem, { isLoading: isUpdating }] = useUpdateMutation ? useUpdateMutation() : [null, { isLoading: false }];
  const [deleteItem, { isLoading: isDeleting }] = useDeleteMutation ? useDeleteMutation() : [null, { isLoading: false }];

  const rows = useMemo(() => {
    const rawList = Array.isArray(listRes)
      ? listRes
      : Array.isArray(listRes?.data)
        ? listRes.data
        : Array.isArray(listRes?.content)
          ? listRes.content
          : [];
    const raw = typeof transformRows === 'function' ? transformRows(rawList) : rawList;
    if (!searchTerm.trim()) return raw;
    const q = searchTerm.trim().toLowerCase();
    return raw.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }, [listRes, searchTerm, transformRows]);

  const { totalElements, totalPages } = extractPaginationMeta(listRes, rows.length, size);

  const handleSave = async (payload, meta = {}) => {
    if (editingRow?.id && updateItem) {
      await updateItem({ id: editingRow.id, data: payload, companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: `${entityName} updated successfully.` }));
    } else if (createItem) {
      await createItem({ data: payload, companyId, idempotencyKey: meta?.idempotencyKey }).unwrap();
      dispatch(addAlert({ type: 'success', message: `${entityName} created successfully.` }));
    }
    setIsModalOpen(false);
    setEditingRow(null);
    refetch();
  };

  const handleDeleteConfirm = async () => {
    if (!deletingRow || !deleteItem) return;
    try {
      await deleteItem({ id: deletingRow.id, companyId }).unwrap();
      dispatch(addAlert({ type: 'success', message: `${entityName} deleted successfully.` }));
      setDeletingRow(null);
      refetch();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: extractHrApiError(err, `Failed to delete ${entityName}.`) }));
      setDeletingRow(null);
    }
  };

  const getRowActions = (row) => {
    const locked = typeof isRowLocked === 'function' ? isRowLocked(row) : false;
    const actions = [
      {
        key: 'audit',
        label: 'Audit History',
        tooltip: 'View Audit History',
        icon: History,
        onClick: () => setAuditRow(row),
        className: 'hover:text-primary hover:bg-primary/10',
      },
    ];

    extraRowActions.forEach((act) => {
      if (!act.when || act.when(row)) {
        actions.push({
          ...act,
          onClick: () => act.onClick(row, refetch),
        });
      }
    });

    if (canUpdate && updateItem && !locked) {
      actions.push({
        key: 'edit',
        label: `Edit ${entityName}`,
        icon: Edit2,
        onClick: () => {
          setEditingRow(row);
          setIsModalOpen(true);
        },
        tooltip: `Edit ${entityName}`,
        className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
      });
    }

    if (canDelete && deleteItem && !locked) {
      actions.push({
        key: 'delete',
        label: `Delete ${entityName}`,
        icon: Trash2,
        onClick: () => setDeletingRow(row),
        tooltip: `Delete ${entityName}`,
        className: 'hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40',
      });
    }

    return actions;
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setPage(1);
  };

  const handleExportCsv = () => {
    if (!rows.length || !columns.length) return;
    const exportCols = columns.filter((c) => (c.key || c.id) && c.label);
    const escapeCsv = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const header = exportCols.map((c) => escapeCsv(c.label)).join(',');
    const body = rows
      .map((r) => exportCols.map((c) => escapeCsv(r?.[c.key || c.id])).join(','))
      .join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || entityName || 'hr-records').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const entityPlural = (title || `${entityName || 'record'}s`).toLowerCase();

  const defaultRenderExpandedRow = (row) => {
    const items = [];
    const seen = new Set();

    const addItem = (key, label, value) => {
      if (!key || seen.has(key) || value === undefined || value === null || value === '') return;
      if (typeof value === 'object') return;
      seen.add(key);
      items.push({ key, label, value: String(value) });
    };

    columns.forEach((col) => {
      const k = col.key || col.id;
      if (k && row?.[k] !== undefined) {
        addItem(k, col.label || k, row[k]);
      }
    });

    fields.forEach((f) => {
      const k = f.name;
      if (!k || k.toLowerCase().includes('password')) return;
      let val = row?.[k];
      if (val !== undefined && val !== null && val !== '' && Array.isArray(f.options)) {
        const match = f.options.find((opt) => String(opt.value) === String(val));
        if (match?.label) val = match.label;
      }
      if (typeof val === 'boolean') val = val ? 'Yes' : 'No';
      addItem(k, f.label || k, val);
    });

    if (row?.createdAt) {
      const d = new Date(row.createdAt);
      addItem('createdAt', 'Created At', Number.isNaN(d.getTime()) ? row.createdAt : d.toLocaleDateString());
    }

    if (items.length === 0) return null;

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6 p-3 sm:p-4 bg-zinc-50/60 dark:bg-[#1D212C]/60 rounded-xl border border-zinc-200/60 dark:border-[#2A2F3D]/60">
        {items.slice(0, 12).map((item) => (
          <div key={item.key} className="space-y-1">
            <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">
              {item.label}
            </span>
            <p className="text-sm font-medium text-zinc-700 dark:text-[#E6E8EE] truncate">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    );
  };

  const effectiveRenderExpandedRow = typeof renderExpandedRow === 'function'
    ? renderExpandedRow
    : defaultRenderExpandedRow;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <DataTable
        title={title}
        columns={columns}
        data={rows}
        loading={isLoading}
        isRefreshing={isFetching}
        onRefresh={refetch}
        onReset={handleResetFilters}
        onResetFilters={handleResetFilters}
        onExport={handleExportCsv}
        searchable
        searchValue={searchTerm}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        itemName={entityPlural}
        emptyMessage={`No ${entityPlural} found`}
        emptyDescription={
          searchTerm.trim()
            ? 'Try adjusting your search or reset filters to see all records.'
            : `Try adjusting your search or create a new ${(entityName || 'record').toLowerCase()}.`
        }
        pageIndexBase={1}
        pagination={{
          page,
          size,
          totalElements,
          totalPages,
        }}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPageSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(1);
        }}
        getRowActions={getRowActions}
        onRowClick={onRowClick}
        expandedRowId={expandedRowId}
        onToggleExpand={(id) => setExpandedRowId((prev) => (prev === id ? null : id))}
        renderExpandedRow={effectiveRenderExpandedRow}
        headerActions={
          shouldShowToolbarCreate && canCreate && createItem ? (
            <Button
              size="sm"
              onClick={() => {
                setEditingRow(null);
                setIsModalOpen(true);
              }}
            >
              <Plus size={14} className="mr-1.5" />
              New {entityName}
            </Button>
          ) : null
        }
      />

      <HrCrudModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingRow(null);
        }}
        title={editingRow?.id ? `Edit ${entityName}` : `New ${entityName}`}
        fields={fields}
        initialData={editingRow}
        companyId={companyId}
        onSubmit={handleSave}
        isSubmitting={isCreating || isUpdating}
      />

      <ConfirmModal
        isOpen={Boolean(deletingRow)}
        onClose={() => setDeletingRow(null)}
        onConfirm={handleDeleteConfirm}
        loading={isDeleting}
        type="danger"
        title={`Delete ${entityName}`}
        message={`Are you sure you want to delete "${getRowLabel(deletingRow)}"?`}
        confirmLabel="Delete"
      />

      <HrAuditDrawer
        isOpen={Boolean(auditRow)}
        onClose={() => setAuditRow(null)}
        row={auditRow}
        entityName={entityName}
        entityLabel={auditRow ? getRowLabel(auditRow) : ''}
        companyId={companyId}
      />
    </div>
  );
}
