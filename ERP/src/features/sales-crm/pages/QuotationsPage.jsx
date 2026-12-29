import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  Eye,
  Printer,
  Send,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import PageHeader from '../../../components/common/PageHeader';
import DataTable, { DataTableStatusBadge } from '../../../components/data-table';
import AuditLogHover from '../../../components/common/AuditLogHover';
import ConfirmModal from '../../../components/common/ConfirmModal';
import useUrlFilters from '../../../hooks/useUrlFilters';
import { extractPaginationMeta } from '../../../utils/paginationHelper';
import {
  useGetCrmQuotationsQuery,
  useConvertQuotationToOrderMutation,
  useApproveCrmQuotationMutation,
  useRejectCrmQuotationMutation,
  useGetCrmAccountsQuery,
} from '../../../api/sales-crm/crm.api';
import QuotationFormModal from '../components/QuotationFormModal';
import QuotationApprovalModal from '../components/QuotationApprovalModal';
import useCrmPermissions from '../hooks/useCrmPermissions';
import QuotationPrintModal from '../components/QuotationPrintModal';

const DEFAULT_COLUMNS = [
  'quotationNumber',
  'accountName',
  'totalAmount',
  'taxAmount',
  'status',
];

export default function QuotationsPage() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const crmBase = companyId ? `/company/${companyId}/sales-crm` : '/sales-crm';

  const [selectedRows, setSelectedRows] = useState([]);
  const [visibleColumns, setVisibleColumns] = useState(DEFAULT_COLUMNS);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [approvingQuote, setApprovingQuote] = useState(null);
  const [directApproveQuote, setDirectApproveQuote] = useState(null);
  const [directRejectQuote, setDirectRejectQuote] = useState(null);
  const [printingQuote, setPrintingQuote] = useState(null);
  const [convertingQuote, setConvertingQuote] = useState(null);

  const {
    page, setPage, setPageSize, apiParams,
    sortBy, sortOrder, handleColumnSort,
    filters, setFilter, resetFilters
  } = useUrlFilters({ defaultPageSize: 10 });

  const { data: quotesRes, isLoading, refetch, isFetching } = useGetCrmQuotationsQuery({
    companyId,
    search: filters.searchKey || undefined,
    status: filters.status || undefined,
    page,
    size: apiParams.size || 10,
  });

  const toArray = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.data?.content)) return res.data.content;
    return [];
  };

  const { data: accountsRes } = useGetCrmAccountsQuery({ companyId, page: 0, size: 100 });
  const accounts = toArray(accountsRes);

  const [convertToOrder, { isLoading: isConverting }] = useConvertQuotationToOrderMutation();
  const [approveQuote, { isLoading: isApprovingDirect }] = useApproveCrmQuotationMutation();
  const [rejectQuote, { isLoading: isRejectingDirect }] = useRejectCrmQuotationMutation();

  const quotations = toArray(quotesRes);
  const { totalElements, totalPages } = extractPaginationMeta(quotesRes, quotations.length, apiParams.size || 10);

  const handleConvertOrderConfirm = async () => {
    if (!convertingQuote) return;
    try {
      await convertToOrder({ id: convertingQuote.id, companyId }).unwrap();
      setConvertingQuote(null);
      refetch();
    } catch (err) {
      console.error('Failed to convert quotation to sales order', err);
    }
  };

  const handleDirectApproveConfirm = async () => {
    if (!directApproveQuote) return;
    try {
      await approveQuote({ id: directApproveQuote.id, companyId }).unwrap();
      setDirectApproveQuote(null);
      refetch();
    } catch (err) {
      console.error('Failed to approve quotation', err);
    }
  };

  const handleDirectRejectConfirm = async () => {
    if (!directRejectQuote) return;
    try {
      await rejectQuote({ id: directRejectQuote.id, companyId, reason: 'Commercial rejection' }).unwrap();
      setDirectRejectQuote(null);
      refetch();
    } catch (err) {
      console.error('Failed to reject quotation', err);
    }
  };

  const basicFilters = useMemo(() => [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'All Statuses', value: '' },
        { label: 'Draft', value: 'DRAFT' },
        { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
        { label: 'Approved', value: 'APPROVED' },
        { label: 'Converted to Order', value: 'CONVERTED_TO_ORDER' },
        { label: 'Rejected', value: 'REJECTED' },
      ],
    },
  ], []);

  const columns = useMemo(() => [
    {
      id: 'quotationNumber',
      label: 'Quote # & Title',
      sortable: true,
      render: (val, q) => {
        return (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`${crmBase}/quotations/${q?.id}`);
              }}
              className="font-semibold text-zinc-900 dark:text-white hover:text-[var(--color-primary)] hover:underline text-xs text-left block transition-colors cursor-pointer"
            >
              {q?.quotationNumber || val || 'Draft Quote'}
            </button>
            <span className="text-[11px] text-zinc-500 block truncate max-w-xs">{q?.title || 'Standard Commercial Supply'}</span>
          </div>
        );
      },
    },
    {
      id: 'accountName',
      label: 'Client Account',
      sortable: true,
      render: (val, q) => (
        <span className="text-xs font-medium text-zinc-800 dark:text-[#E6E8EE]">
          {q?.accountName || val || 'Direct Customer'}
        </span>
      ),
    },
    {
      id: 'totalAmount',
      label: 'Total Value (₹)',
      sortable: true,
      render: (val, q) => (
        <div className="space-y-0.5 text-xs">
          <span className="font-mono font-bold text-primary block">
            ₹{Number(q?.totalAmount ?? val ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-zinc-400 font-mono">
            Taxes: ₹{Number(q?.taxAmount ?? 0).toLocaleString('en-IN')}
          </span>
        </div>
      ),
    },
    {
      id: 'taxAmount',
      label: 'Tax Amount',
      render: (val, q) => (
        <span className="text-xs font-mono text-zinc-500">
          ₹{Number(q?.taxAmount ?? val ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      render: (val, q) => {
        const s = q?.status || (typeof val === 'string' ? val : 'DRAFT');
        let statusType = 'neutral';
        if (s === 'APPROVED') statusType = 'success';
        else if (s === 'PENDING_APPROVAL') statusType = 'warning';
        else if (s === 'CONVERTED_TO_ORDER') statusType = 'primary';
        else if (s === 'REJECTED') statusType = 'danger';

        return (
          <DataTableStatusBadge
            status={s.replace(/_/g, ' ')}
            variant={statusType}
          />
        );
      },
    },
  ], [crmBase, navigate]);

  const { quotations: quotePerms } = useCrmPermissions();

  const rowActions = useMemo(() => {
    const actions = [
      {
        key: 'audit',
        component: ({ row }) => <AuditLogHover audit={row.audit} />,
      },
    ];
    if (quotePerms.canSubmitApproval) {
      actions.push({
        key: 'submit',
        label: 'Submit for Approval',
        icon: Send,
        tooltip: 'Submit',
        hidden: (row) => row.status !== 'DRAFT' && row.status !== 'REJECTED',
        className: 'hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20',
        onClick: (row) => setApprovingQuote(row),
      });
    }
    if (quotePerms.canApprove || quotePerms.canUpdate) {
      actions.push({
        key: 'approve',
        label: 'Approve Quotation',
        icon: CheckCircle2,
        tooltip: 'Approve Quote',
        hidden: (row) => row.status !== 'PENDING_APPROVAL',
        className: 'hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20',
        onClick: (row) => setDirectApproveQuote(row),
      });
      actions.push({
        key: 'reject',
        label: 'Reject Quotation',
        icon: AlertCircle,
        tooltip: 'Reject Quote',
        hidden: (row) => row.status !== 'PENDING_APPROVAL',
        className: 'hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20',
        onClick: (row) => setDirectRejectQuote(row),
      });
    }
    if (quotePerms.canConvertOrder) {
      actions.push({
        key: 'convert',
        label: 'Convert to Order',
        icon: ArrowRightLeft,
        tooltip: 'Convert PO',
        hidden: (row) => row.status !== 'APPROVED',
        className: 'hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/20',
        onClick: (row) => setConvertingQuote(row),
      });
    }
    actions.push({
      key: 'print',
      label: 'Print',
      icon: Printer,
      tooltip: 'Print Quotation',
      onClick: (row) => setPrintingQuote(row),
    });
    if (quotePerms.canRead) {
      actions.push({
        key: 'view',
        label: 'View Details',
        icon: Eye,
        tooltip: 'View Details',
        className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
        onClick: (row) => navigate(`${crmBase}/quotations/${row.id}`),
      });
    }
    return actions;
  }, [crmBase, navigate, quotePerms.canSubmitApproval, quotePerms.canConvertOrder, quotePerms.canRead]);

  const renderExpandedRow = (q) => {
    const quoteDate = q?.quotationDate ? new Date(q.quotationDate).toLocaleDateString() : '-';
    const validUntil = q?.validUntil ? new Date(q.validUntil).toLocaleDateString() : '-';
    const createdAt = q?.createdAt ? new Date(q.createdAt).toLocaleDateString() : '-';

    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6 p-3 sm:p-4 bg-zinc-50/60 dark:bg-[#1D212C]/60 rounded-xl border border-zinc-200/60 dark:border-[#2A2F3D]/60">
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Quotation #</span>
          <p className="text-sm font-semibold font-mono text-zinc-900 dark:text-[#E6E8EE]">{q?.quotationNumber || '-'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Title</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5] truncate">{q?.title || 'Standard Commercial Supply'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Client Account</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{q?.accountName || 'Direct Customer'}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Status</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{(q?.status || 'DRAFT').replace(/_/g, ' ')}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Subtotal</span>
          <p className="text-sm font-medium font-mono text-zinc-700 dark:text-[#A0A6B5]">
            ₹{Number(q?.subtotalAmount ?? q?.subTotal ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Tax Amount</span>
          <p className="text-sm font-medium font-mono text-zinc-700 dark:text-[#A0A6B5]">
            ₹{Number(q?.taxAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Total Value</span>
          <p className="text-sm font-semibold font-mono text-primary">
            ₹{Number(q?.totalAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Quote Date</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{quoteDate}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Valid Until</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{validUntil}</p>
        </div>
        <div className="space-y-1">
          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Created At</span>
          <p className="text-sm font-medium text-zinc-700 dark:text-[#A0A6B5]">{createdAt}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-zinc-50/50 dark:bg-[#0F1117] min-w-0 min-h-0">
      <PageHeader
        title="Commercial Quotations"
        description="Managing quotations, GST tax computations, and workflow approvals"
      >
        {quotePerms.canCreate && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-primary flex items-center gap-2 text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Quotation</span>
          </button>
        )}
      </PageHeader>

 <div className="flex-1 overflow-hidden flex flex-col min-w-0 min-h-0">
        <DataTable
          permissionFeature="CRM_QUOTATIONS"
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          columns={columns}
          data={quotations}
          rowKey="id"
          loading={isLoading}
          isRefreshing={isFetching}

          // Search
          searchable
          searchValue={filters.searchKey || ''}
          searchPlaceholder="Search quotation number, title..."
          onSearchChange={(val) => setFilter('searchKey', val)}

          // Filters
          filters={basicFilters}
          filterValues={filters}
          onFilterChange={setFilter}

          // Reset & Refresh
          onReset={resetFilters}
          onRefresh={refetch}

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
          onToggleExpand={(id) => setExpandedRowId((prev) => (prev === id ? null : id))}
          renderExpandedRow={renderExpandedRow}

          // Pagination
          pagination={{
            page,
            pageSize: apiParams.size || 10,
            totalPages,
            totalElements,
          }}
          pageIndexBase={0}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemName="quotations"

          // Empty State
          emptyMessage="No quotations found"
          emptyDescription="Try adjusting your search query or status filter to find quotations."
        />
      </div>

      {/* Modals */}
      <QuotationFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        companyId={companyId}
        accounts={accounts}
        onSuccess={() => refetch()}
      />

      <QuotationApprovalModal
        isOpen={!!approvingQuote}
        onClose={() => setApprovingQuote(null)}
        quotation={approvingQuote}
        companyId={companyId}
        onSuccess={() => refetch()}
      />

      <QuotationPrintModal
        isOpen={!!printingQuote}
        onClose={() => setPrintingQuote(null)}
        quotation={printingQuote}
      />

      <ConfirmModal
        isOpen={!!directApproveQuote}
        onClose={() => setDirectApproveQuote(null)}
        onConfirm={handleDirectApproveConfirm}
        title="Approve Commercial Quotation"
        message={`Approve quotation "${directApproveQuote?.quotationNumber || directApproveQuote?.title}"? This approves the discount threshold and makes the quotation ready to be sent or converted to a Sales Order.`}
        confirmText={isApprovingDirect ? 'Approving...' : 'Approve Quotation'}
        variant="primary"
      />

      <ConfirmModal
        isOpen={!!directRejectQuote}
        onClose={() => setDirectRejectQuote(null)}
        onConfirm={handleDirectRejectConfirm}
        title="Reject Commercial Quotation"
        message={`Reject quotation "${directRejectQuote?.quotationNumber || directRejectQuote?.title}"? Status will be marked as REJECTED.`}
        confirmText={isRejectingDirect ? 'Rejecting...' : 'Reject Quotation'}
        variant="danger"
      />

      <ConfirmModal
        isOpen={!!convertingQuote}
        onClose={() => setConvertingQuote(null)}
        onConfirm={handleConvertOrderConfirm}
        title="Convert Quotation to Sales Order"
        message={`Convert quote "${convertingQuote?.quotationNumber || convertingQuote?.title}" into an official Sales Order? This will reserve inventory allocations and generate downstream invoice schedules.`}
        confirmText={isConverting ? 'Converting...' : 'Convert to Order'}
        variant="primary"
      />
    </div>
  );
}


