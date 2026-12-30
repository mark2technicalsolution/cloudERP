import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2, PlusCircle, Eye, CheckCircle, XCircle, AlertTriangle
} from 'lucide-react';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import {
  useGetOrganizationsQuery,
  useUpdateOrganizationStatusMutation,
} from '../../../api/sso';
import { useRoutePath } from '../../../hooks/useRoutePath';
import PageHeader from '../../../components/common/PageHeader';
import DataTable, { DataTableStatusBadge } from '../../../components/data-table';
import useListQuery from '../../../hooks/useListQuery';

export default function OrganizationList() {
  const { buildPath } = useRoutePath();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  // Unified list query hook with server pagination, debounced search & URL state
  const list = useListQuery(useGetOrganizationsQuery, {
    defaultPageSize: 10,
    searchParam: 'search',
  });

  const [updateOrgStatus] = useUpdateOrganizationStatusMutation();
  const [selectedRows, setSelectedRows] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState([
    'code',
    'name',
    'status',
    'companyCount',
    'memberCount',
    'createdAt',
  ]);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const orgs = list.items || [];
  const statusFilter = list.filters.status || 'All';

  const handleStatusToggle = async (org) => {
    const newStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await updateOrgStatus({ id: org.id, status: newStatus }).unwrap();
      dispatch(addAlert({ type: 'success', message: `Organization ${newStatus === 'ACTIVE' ? 'activated' : 'suspended'} successfully.` }));
      list.refetch();
    } catch (e) {
      dispatch(addAlert({ type: 'error', message: 'Failed to update organization status.' }));
    }
  };

  const handleColumnSort = (key) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const sortedOrgs = useMemo(() => {
    const copy = [...orgs];
    copy.sort((a, b) => {
      let valA = a?.[sortBy];
      let valB = b?.[sortBy];
      if (sortBy === 'companyCount' || sortBy === 'memberCount') {
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      if (sortBy === 'createdAt') {
        valA = valA ? new Date(valA).getTime() : 0;
        valB = valB ? new Date(valB).getTime() : 0;
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA || '').toLowerCase();
      const strB = String(valB || '').toLowerCase();
      return sortOrder === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
    return copy;
  }, [orgs, sortBy, sortOrder]);

  const columns = useMemo(() => [
    {
      id: 'code',
      label: 'Code',
      sortable: true,
      render: (val, row) => (
        <span className="font-mono text-[11px] font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-2)] px-2 py-0.5 rounded border border-[var(--color-border)]">
          {row.code || '—'}
        </span>
      ),
    },
    {
      id: 'name',
      label: 'Organization',
      sortable: true,
      render: (val, row) => (
        <Link
          to={buildPath(`/super-admin/organizations/${row.id}`)}
          onClick={(e) => e.stopPropagation()}
          className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] transition-colors truncate block max-w-[240px]"
        >
          {row.name}
        </Link>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      render: (val, row) => <DataTableStatusBadge status={row.status || 'UNKNOWN'} />,
    },
    {
      id: 'companyCount',
      label: 'Companies',
      sortable: true,
      render: (val, row) => (
        <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
          {row.companyCount !== undefined ? row.companyCount : '—'}
        </span>
      ),
    },
    {
      id: 'memberCount',
      label: 'Members',
      sortable: true,
      render: (val, row) => (
        <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
          {row.memberCount !== undefined ? row.memberCount : '—'}
        </span>
      ),
    },
    {
      id: 'createdAt',
      label: 'Created',
      sortable: true,
      render: (val, row) => (
        <span className="text-[var(--color-text-secondary)]">
          {row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
        </span>
      ),
    },
  ], [buildPath]);

  const rowActions = useMemo(() => [
    {
      key: 'view',
      label: 'View Details',
      tooltip: 'View Organization Details',
      icon: Eye,
      onClick: (row) => navigate(buildPath(`/super-admin/organizations/${row.id}`)),
    },
    {
      key: 'toggle-status',
      label: (row) => (row.status === 'ACTIVE' ? 'Suspend' : 'Activate'),
      tooltip: (row) => (row.status === 'ACTIVE' ? 'Suspend Organization' : 'Activate Organization'),
      icon: (row) => (row.status === 'ACTIVE' ? XCircle : CheckCircle),
      danger: (row) => row.status === 'ACTIVE',
      variant: (row) => (row.status === 'ACTIVE' ? undefined : 'emerald'),
      onClick: (row) => handleStatusToggle(row),
    },
  ], [navigate, buildPath]);

  const basicFilters = useMemo(() => [
    {
      id: 'status',
      label: 'Status',
      options: ['All', 'ACTIVE', 'SUSPENDED', 'INACTIVE'],
    },
  ], []);

  const isLoading = list.loading;
  const isFetching = list.isFetching;

  return (
    <div className="flex flex-col h-full bg-[var(--color-surface)] relative min-w-0 min-h-0 animate-fade-in">
      <PageHeader
        title="Organizations"
        description="All tenant organizations on the platform."
      >
        <Link
          to={buildPath('/super-admin/organizations/provision')}
          className="btn-primary flex items-center gap-2"
        >
          <PlusCircle size={16} />
          <span>Provision Organization</span>
        </Link>
      </PageHeader>

      {list.error && (
        <div className="flex items-start gap-2.5 px-3 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-400">
          <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-500" />
          <div>
            <span className="font-semibold block mb-0.5">Failed to load organizations</span>
            <code className="font-mono bg-rose-100 dark:bg-rose-900/50 px-1 rounded">GET /api/sso/admin/organizations</code> returned an error.
            Check that the platform admin API is running and you have System Admin access.
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <DataTable
          showIndex
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          columns={columns}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}
          data={sortedOrgs}
          rowKey="id"
          loading={isLoading}
          isRefreshing={isFetching}
          searchable
          searchValue={list.searchTerm || ''}
          searchPlaceholder="Search organizations by name or code..."
          onSearchChange={list.setSearch}
          filters={basicFilters}
          filterValues={{ status: statusFilter }}
          onFilterChange={(id, val) => {
            if (val === 'All') list.setFilter(id, '');
            else list.setFilter(id, val);
          }}
          onReset={list.resetFilters}
          onRefresh={list.refetch}
          sort={{ key: sortBy, direction: sortOrder }}
          onSortChange={({ key }) => handleColumnSort(key)}
          rowActions={rowActions}
          onRowClick={(row) => navigate(buildPath(`/super-admin/organizations/${row.id}`))}
          pagination={{
            page: list.paginationProps.currentPage,
            pageSize: list.paginationProps.pageSize,
            totalPages: list.paginationProps.totalPages || 1,
            totalElements: list.total,
          }}
          onPageChange={list.paginationProps.onPageChange}
          onPageSizeChange={list.paginationProps.onPageSizeChange}
          itemName="organizations"
          emptyMessage="No organizations found"
          emptyDescription="Try adjusting your search keywords or filter criteria to find organizations."
        />
      </div>
    </div>
  );
}
