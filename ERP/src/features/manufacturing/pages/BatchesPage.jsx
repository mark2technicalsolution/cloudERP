import React, { useState, useMemo } from 'react';
import { PackageOpen, Boxes } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useGetBatchesQuery } from '../../../api/inventory';
import PageHeader from '../../../components/common/PageHeader';
import ModuleTabs, { manufacturingTabs } from '../../../components/module-tabs';
import DataTable from '../../../components/data-table';
import AuditLogHover from '../../../components/common/AuditLogHover';
import useApiFilters from '../../../hooks/useApiFilters';
import FILTER_CONFIGS from '../../../constants/filterConfigs';
import { exportRowsToCsv } from '../utils/manufacturingExport';

const renderBatchStatusBadge = (status) => {
  const s = (status || 'ACTIVE').toUpperCase();
  const cls =
    s === 'ACTIVE' || s === 'PASSED' || s === 'AVAILABLE'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
      : s === 'EXPIRED' || s === 'REJECTED'
      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-[#F0616D] dark:border-red-500/20'
      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-[#F5B544] dark:border-amber-500/20';
  return (
    <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${cls}`}>
      {s.replace(/_/g, ' ')}
    </span>
  );
};

export default function BatchesPage() {
  const companyId =
    useParams().companyId ||
    JSON.parse(localStorage.getItem('selected_company'))?.id ||
    JSON.parse(localStorage.getItem('auth_user'))?.companyCode;

  const {
    filterBarProps,
    paginationProps,
    sortBy,
    sortOrder,
    filters,
    page,
    pageSize,
    handleColumnSort,
  } = useApiFilters(FILTER_CONFIGS.batches, { defaultPageSize: 10, defaultSortBy: 'id-desc' });

  const search = filterBarProps.searchTerm || '';
  const statusFilter = filters.status || '';

  const { data: batches = [], isLoading, isFetching, refetch } = useGetBatchesQuery(companyId);
  const [selectedBatches, setSelectedBatches] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState([
    'batchNumber',
    'product',
    'manufacturingDate',
    'expiryDate',
    'status',
  ]);

  const filtered = useMemo(() => {
    return batches.filter((b) => {
      const batchNum = b.batchNumber || b.id || '';
      const prod = b.product || b.productId || '';
      const matchesSearch =
        !search ||
        prod.toLowerCase().includes(search.toLowerCase()) ||
        batchNum.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter
        ? b.status === statusFilter || b.qualityStatus === statusFilter
        : true;
      return matchesSearch && matchesStatus;
    });
  }, [batches, search, statusFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const getVal = (item, field) => {
        if (field === 'product') return item.product || item.productId || '';
        if (field === 'status') return item.status || item.qualityStatus || '';
        return item.batchNumber || item.id || '';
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
      key: 'batchNumber',
      label: 'Batch Number',
      sortable: true,
      render: (_, b) => (
        <div className="flex items-center gap-2">
          <PackageOpen size={14} className="text-zinc-400 dark:text-zinc-500" />
          <span className="font-mono text-xs font-semibold text-primary dark:text-blue-400">
            {b?.batchNumber || b?.id}
          </span>
        </div>
      ),
    },
    {
      key: 'product',
      label: 'Product / Item',
      sortable: true,
      render: (_, b) => (
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {b?.product || b?.productId || 'Stock Item'}
        </span>
      ),
    },
    {
      key: 'manufacturingDate',
      label: 'Mfg Date',
      render: (_, b) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {b?.manufacturingDate || (b?.createdAt ? b.createdAt.substring(0, 10) : '—')}
        </span>
      ),
    },
    {
      key: 'expiryDate',
      label: 'Expiry Date',
      render: (_, b) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{b?.expiryDate || '—'}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (_, b) => renderBatchStatusBadge(b?.status || b?.qualityStatus || 'ACTIVE'),
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'manufacturing-batches.csv',
      ['Batch Number', 'Product / Item', 'Mfg Date', 'Expiry Date', 'Status'],
      sorted.map((b) => [
        b.batchNumber || b.id,
        b.product || b.productId || 'Stock Item',
        b.manufacturingDate || (b.createdAt ? b.createdAt.substring(0, 10) : ''),
        b.expiryDate || '',
        b.status || b.qualityStatus || 'ACTIVE',
      ])
    );
  };

  return (
    <div className="flex flex-col h-full bg-[var(--color-bg-base)] dark:bg-[var(--color-bg-base)] animate-in fade-in min-w-0 min-h-0">
      <PageHeader
        title="Batch Tracking & QC"
        description="Track inventory batches, manufacturing lots, and quality status"
        icon={Boxes}
      />

      <ModuleTabs tabs={manufacturingTabs} />

 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          permissionFeature="MANUFACTURING"
          selectable
          rowKey="id"
          selectedRows={selectedBatches}
          onSelectionChange={setSelectedBatches}
          columns={columns}
          data={paginated}
          loading={isLoading}
          isRefreshing={isFetching}
          searchable
          searchValue={search}
          searchPlaceholder="Search batches or products..."
          onSearchChange={(val) => filterBarProps.onSearchChange(val)}
          filters={[
            {
              key: 'status',
              label: 'Status',
              type: 'select',
              options: [
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Passed', value: 'PASSED' },
                { label: 'Available', value: 'AVAILABLE' },
                { label: 'Expired', value: 'EXPIRED' },
                { label: 'Rejected', value: 'REJECTED' },
              ],
            },
          ]}
          filterValues={{ status: statusFilter }}
          onFilterChange={(key, val) => filterBarProps.onFilterChange(key, val)}
          onReset={() => {
            filterBarProps.onClearAll();
            setSelectedBatches([]);
          }}
          onRefresh={refetch}
          onExport={handleExport}
          visibleColumns={visibleColumns}
          onVisibleColumnsChange={setVisibleColumns}
          sort={{ key: sortBy, direction: sortOrder }}
          onSortChange={({ key }) => handleColumnSort(key)}
          pagination={{
            page: paginationProps.page,
            pageSize: paginationProps.pageSize,
            totalPages,
            totalElements: sorted.length,
          }}
          pageIndexBase={0}
          onPageChange={paginationProps.onPageChange}
          onPageSizeChange={paginationProps.onPageSizeChange}
          rowActions={(row) => [
            {
              key: 'audit',
              component: ({ row: item }) => <AuditLogHover audit={item.audit} />,
            },
          ]}
          itemName="batches"
          emptyMessage="No batches found"
          emptyDescription="No batches recorded for this company in inventory."
        />
      </div>
    </div>
  );
}
