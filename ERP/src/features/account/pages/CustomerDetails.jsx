import { useReceiptRefresh } from '../../../hooks/useReceiptRefresh';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  User, MapPin, Activity, AlertCircle,
  FileText, Receipt, ShoppingCart, ArrowRightLeft, FileSearch, FileCheck2,
  Download, Shield, Clock, IndianRupee, CheckCircle,
  Calendar, Hash, Building, Edit2, Trash2, Printer, BookOpen,
  Plus, ExternalLink, LayoutDashboard,
} from 'lucide-react';
import { customersApi } from '../../../api/account';
import Pagination from '../../../components/common/Pagination';
import EmptyState from '../../../components/common/EmptyState';
import KPICard from '../../../components/common/KPICard';
import RequirePermission from '../../../components/common/RequirePermission';
import EntityHeader from '../../../components/common/EntityHeader';
import DetailsSummaryStrip from '../../../components/common/DetailsSummaryStrip';
import DetailsSection from '../../../components/common/DetailsSection';
import DetailsTabs from '../../../components/common/DetailsTabs';
import PageContainer from '../../../components/layout/PageContainer';
import InfoCard, { InfoField } from '../../../components/common/InfoCard';
import QuickActionsCard from '../../../components/common/QuickActionsCard';
import CustomerFormModal from '../components/CustomerFormModal';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { confirmDialog } from '../../../utils/confirmDialog';
import { useRoutePath } from '../../../hooks/useRoutePath';
import { PageLoader } from '../../../components/common/SkeletonLoader';

/* ─────────────────────────────────────────────────────────────────
   Detail tabs definition (local — not routing-based)
───────────────────────────────────────────────────────────────── */
const TABS = [
  { id: 'overview',      label: 'Overview',     icon: LayoutDashboard },
  { id: 'ledger',        label: 'Ledger',        icon: BookOpen },
  { id: 'invoices',      label: 'Invoices',      icon: FileText },
  { id: 'receipts',      label: 'Receipts',      icon: Receipt },
  { id: 'orders',        label: 'Orders',        icon: ShoppingCart },
  { id: 'credit-notes',  label: 'Credit Notes',  icon: FileSearch },
  { id: 'debit-notes',   label: 'Debit Notes',   icon: FileCheck2 },
  { id: 'transactions',  label: 'Transactions',  icon: ArrowRightLeft },
  { id: 'documents',     label: 'Documents',     icon: Download },
  { id: 'audit',         label: 'Audit Log',     icon: Shield },
];

/* ─────────────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────────────── */
function formatCurrency(amount) {
  return `₹${(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/* ─────────────────────────────────────────────────────────────────
   Credit utilization progress bar (local — ledger-specific UI)
───────────────────────────────────────────────────────────────── */
function CreditUtilizationSection({ outstanding, ledgerInfo }) {
  const used = outstanding.totalOutstanding || 0;
  const limit = ledgerInfo.creditLimit || 0;
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  return (
    <DetailsSection title="Credit Utilization" icon={Activity} className="border-0 border-b border-[var(--color-border)]">
      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
          <span className="text-xs font-semibold py-0.5 px-2 rounded text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40">
            Outstanding: {formatCurrency(used)}
          </span>
          <span className="text-xs font-semibold py-0.5 px-2 rounded text-[var(--color-text-secondary)] bg-[var(--color-surface-2)]">
            Limit: {formatCurrency(limit)}
          </span>
        </div>
        <div className="overflow-hidden h-2.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-rose-500 rounded-full transition-colors"
          />
        </div>
        <div className="flex justify-between text-[11px] font-semibold text-[var(--color-text-muted)] mt-1.5">
          <span>0%</span>
          <span>
            Available:{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              {formatCurrency(ledgerInfo.availableCredit)}
            </span>
          </span>
          <span>100%</span>
        </div>
      </div>

      {/* Balance metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-3.5 border-t border-[var(--color-border)]">
        {[
          { label: 'Opening Balance',  value: formatCurrency(ledgerInfo.openingBalance),   color: 'text-[var(--color-text-primary)]' },
          { label: 'Current Balance',  value: formatCurrency(ledgerInfo.currentBalance),   color: 'text-[var(--color-text-primary)]' },
          { label: 'Overdue Amount',   value: formatCurrency(outstanding.overdueAmount),   color: 'text-rose-600 dark:text-rose-400' },
          { label: 'Not Yet Due',      value: formatCurrency(outstanding.notYetDueAmount), color: 'text-[var(--color-text-primary)]' },
        ].map((m) => (
          <div key={m.label}>
            <p className="text-xs text-[var(--color-text-muted)]">
              {m.label}
            </p>
            <p className={`text-sm font-semibold tabular-nums mt-0.5 ${m.color}`}>{m.value}</p>
          </div>
        ))}
      </div>
    </DetailsSection>
  );
}

/* ─────────────────────────────────────────────────────────────────
   Simple tab content card wrapper
───────────────────────────────────────────────────────────────── */
function TabCard({ title, count, children }) {
  return (
    <DetailsSection
      title={title}
      noPadding
      action={
        count != null ? (
          <span className="text-[11px] font-semibold bg-[var(--color-surface-2)] text-[var(--color-text-secondary)] px-2 py-0.5 rounded-md border border-[var(--color-border)]">
            {count} Total
          </span>
        ) : null
      }
    >
      {children}
    </DetailsSection>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main page
═══════════════════════════════════════════════════════════════ */
export default function CustomerDetails() {
  const { id }          = useParams();
  const navigate        = useNavigate();
  const { buildPath }   = useRoutePath();
  const dispatch        = useAppDispatch();

  const [customer,         setCustomer]         = useState(null);
  const [loading,          setLoading]           = useState(true);
  const [error,            setError]             = useState(null);
  const [activeTab,        setActiveTab]         = useState('overview');
  const [page,             setPage]              = useState(0);
  const [pageSize,         setPageSize]          = useState(10);
  const [isEditModalOpen,  setIsEditModalOpen]   = useState(false);

  /* Reset page when tab changes */
  useEffect(() => { setPage(0); }, [activeTab]);

  /* Client-side paginator */
  const paginate = (arr) => (arr || []).slice(page * pageSize, (page + 1) * pageSize);

  /* ── Data fetching ── */
  const fetchCustomer = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await customersApi.getById(id);
      setCustomer(response?.data || response?.content || response);
    } catch (err) {
      console.error('Failed to fetch customer details:', err);
      setError(
        err.response?.status === 404
          ? 'Customer Not Found'
          : 'Failed to load customer details.'
      );
    } finally {
      setLoading(false);
    }
  };
  useReceiptRefresh(() => fetchCustomer());

  useEffect(() => { if (id) fetchCustomer(); }, [id]);

  /* ── Delete handler ── */
  const handleDelete = async () => {
    const confirmed = await confirmDialog({
      title:   'Delete Customer',
      message: 'Are you sure you want to delete this customer? This action cannot be undone.',
    });
    if (!confirmed) return;
    try {
      await customersApi.delete(id);
      dispatch(addAlert({ type: 'success', message: 'Customer deleted successfully' }));
      navigate(buildPath('/accounts/masters/customers'));
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: err.response?.data?.message || 'Failed to delete customer' }));
    }
  };

  /* ── Loading state ── */
  if (loading) return <PageLoader />;

  /* ── Error / not-found state ── */
  if (error || !customer) {
    return (
      <div className="p-8 mt-6 max-w-lg mx-auto bg-[var(--color-surface)] rounded-none border border-rose-200 dark:border-rose-800/40 text-center animate-fade-in">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={24} />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-[#E6E8EE] mb-2">{error || 'Customer Not Found'}</h2>
        <p className="text-sm text-zinc-500 mb-6">We couldn't find the requested customer record.</p>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-semibold transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  /* ── Derived data ── */
  const ledgerInfo   = customer.ledgerInformation || {};
  const stats        = customer.statistics        || {};
  const outstanding  = customer.outstandingDetails || {};
  const invoices     = customer.salesInvoices      || [];
  const receipts     = customer.receipts           || [];
  const orders       = customer.salesOrders        || [];
  const creditNotes  = customer.creditNotes        || [];
  const debitNotes   = customer.debitNotes         || [];
  const transactions = customer.recentTransactions || [];
  const ledgerEntries = customer.ledgerEntries     || [];

  /* ── KPI card strip (rendered inside EntityHeader's bottomSlot) ── */
  const kpiStrip = (
    <DetailsSummaryStrip
      className="mb-2.5"
      items={[
        {
          label: 'Outstanding',
          value: formatCurrency(outstanding.totalOutstanding),
          variant: outstanding.totalOutstanding > 0 ? 'danger' : 'success',
        },
        { label: 'Credit Limit', value: formatCurrency(ledgerInfo.creditLimit) },
        { label: 'Available Credit', value: formatCurrency(ledgerInfo.availableCredit), variant: 'success' },
        { label: 'Total Sales', value: formatCurrency(stats.totalSales) },
        { label: 'Invoices / Pending', value: `${stats.totalInvoices || 0} (${formatCurrency(stats.totalPending)})`, variant: stats.totalPending > 0 ? 'warning' : 'default' },
      ]}
      className="border-x-0 border-b-0"
    />
  );

  /* ── Header actions config ── */
  const headerActions = [
    {
      label:     'Edit',
      icon:      Edit2,
      variant:   'secondary',
      permission: { module: 'CUSTOMERS', action: 'UPDATE', behavior: 'disable' },
      onClick:   () => setIsEditModalOpen(true),
    },
    {
      label:     'Delete',
      icon:      Trash2,
      variant:   'danger',
      permission: { module: 'CUSTOMERS', action: 'DELETE', behavior: 'hide' },
      onClick:   handleDelete,
    },
    {
      label:  'More Actions',
      type:   'dropdown',
      variant: 'primary',
      items: [
        {
          label: 'Create Invoice',
          icon:  FileText,
          permission: { module: 'SALES_INVOICES', action: 'CREATE' },
          onClick: () => navigate(buildPath('/sales/invoices'), { state: { customerId: customer.id, openCreate: true } }),
        },
        {
          label: 'Record Receipt',
          icon:  Receipt,
          permission: { module: 'RECEIPTS', action: 'CREATE' },
          onClick: () => navigate(buildPath('/accounts/finance/receipts/new'), { state: { customerId: customer.id } }),
        },
        { type: 'divider' },
        {
          label:   'Print Statement',
          icon:    Printer,
          onClick: () => window.print(),
        },
        {
          label:   'Export PDF',
          icon:    Download,
          onClick: () => window.print(),
        },
      ],
    },
  ];

  /* ── Header metadata chips ── */
  const headerMetadata = [
    { icon: Hash,     label: customer.customerCode || 'N/A' },
    { icon: Building, label: customer.companyName  || 'N/A' },
    {
      icon:  Clock,
      label: `Updated ${customer.updatedAt ? new Date(customer.updatedAt).toLocaleDateString() : 'N/A'}`,
    },
  ];

  /* ── Quick Actions config ── */
  const quickActions = [
    {
      label:       'Create Invoice',
      icon:        FileText,
      iconBg:      'bg-blue-50',
      iconColor:   'text-blue-600',
      trailingIcon: Plus,
      permission:  { module: 'SALES_INVOICES', action: 'CREATE' },
      onClick: () => navigate(buildPath('/sales/invoices'), { state: { customerId: customer.id, openCreate: true } }),
    },
    {
      label:       'Record Receipt',
      icon:        Receipt,
      iconBg:      'bg-emerald-50',
      iconColor:   'text-emerald-600',
      trailingIcon: Plus,
      permission:  { module: 'RECEIPTS', action: 'CREATE' },
      onClick: () => navigate(buildPath('/accounts/finance/receipts/new'), { state: { customerId: customer.id } }),
    },
    {
      label:       'View Ledger',
      icon:        BookOpen,
      iconBg:      'bg-[var(--color-primary-light)]',
      iconColor:   'text-[var(--color-primary)]',
      trailingIcon: ExternalLink,
      permission:  { module: 'GENERAL_LEDGER', action: 'READ' },
      onClick: () => setActiveTab('ledger'),
    },
  ];

  /* ════════════════════════════════════
     Render
  ════════════════════════════════════ */
  return (
    <div className="pb-0 bg-[var(--color-surface)] min-h-full flex flex-col">

      {/* ── EntityHeader (sticky) ── */}
      <EntityHeader
        onBack={() => navigate(-1)}
        title={customer.customerName}
        badge={{ isActive: customer.isActive }}
        metadata={headerMetadata}
        actions={headerActions}
        bottomSlot={kpiStrip}
        sticky
      />

      {/* ── Page body ── */}
      <PageContainer maxWidth="w-full" className="flex-1">
        <div className="flex flex-col lg:flex-row gap-0 flex-1">

          {/* ── Left sidebar ── */}
          <div className="w-full lg:w-72 xl:w-80 shrink-0 space-y-0 lg:border-r lg:border-[var(--color-border)] bg-[var(--color-surface)]">

            {/* Customer Details */}
            <InfoCard
              title="Customer Details"
              icon={User}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
              className="border-0 border-b border-[var(--color-border)]"
            >
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                <div className="col-span-2">
                  <InfoField label="Email Address" value={customer.email} />
                </div>
                <InfoField label="Phone Number"  value={customer.phone} />
                <InfoField label="GSTIN"         value={customer.gstin}  mono highlight />
                <InfoField label="PAN Number"    value={customer.panNo}  mono />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] mb-1">
                    Account Status
                  </p>
                  <RequirePermission module="CUSTOMERS" action="UPDATE" behavior="disable">
                    <label className="relative inline-flex items-center cursor-pointer group">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={customer.isActive}
                        onChange={async (e) => {
                          const newStatus = e.target.checked;
                          try {
                            if (newStatus) {
                              await customersApi.activate(customer.id);
                            } else {
                              await customersApi.deactivate(customer.id);
                            }
                            setCustomer((prev) => ({ ...prev, isActive: newStatus }));
                            dispatch(addAlert({
                              type: 'success',
                              message: `Customer ${newStatus ? 'activated' : 'deactivated'} successfully`,
                            }));
                          } catch (err) {
                            dispatch(addAlert({
                              type: 'error',
                              message: err?.response?.data?.message || 'Failed to update status',
                            }));
                          }
                        }}
                      />
                      <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[1.6px] after:left-[1.6px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-colors peer-checked:bg-emerald-500" />
                      <span className="ml-2 text-sm font-bold text-zinc-700 group-hover:text-zinc-900 dark:text-[#E6E8EE] dark:group-hover:text-white transition-colors">
                        {customer.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </label>
                  </RequirePermission>
                </div>
              </div>
            </InfoCard>

            {/* Billing Address */}
            <InfoCard
              title="Billing Address"
              icon={MapPin}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              className="border-0 border-b border-[var(--color-border)]"
            >
              {(() => {
                const cityState = [customer.city, customer.state].filter(Boolean).join(', ');
                const lines = [customer.addressLine1, cityState, customer.country].filter(Boolean);
                if (lines.length === 0) {
                  return (
                    <p className="text-xs text-[var(--color-text-muted)]">No billing address recorded.</p>
                  );
                }
                return (
                  <div className="space-y-0.5">
                    {lines.map((line, i) => (
                      <p key={i} className={`text-sm font-medium ${i === 0 ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`}>
                        {line}
                      </p>
                    ))}
                  </div>
                );
              })()}
            </InfoCard>

            {/* Quick Actions — reusable generic component */}
            <QuickActionsCard title="Quick Actions" actions={quickActions} className="border-0" />
          </div>

          {/* ── Right content ── */}
          <div className="w-full lg:flex-1 min-w-0 space-y-0 bg-[var(--color-surface)] flex flex-col">

            {/* Detail tabs */}
            <DetailsTabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

            {/* Tab content panels */}
            <div>

              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="animate-fade-in space-y-0">
                  <CreditUtilizationSection
                    outstanding={outstanding}
                    ledgerInfo={ledgerInfo}
                  />

                  {/* Ageing Summary */}
                  <DetailsSection
                    title="Ageing Summary"
                    icon={Calendar}
                    noPadding
                    className="border-0 border-b border-[var(--color-border)]"
                  >
                    {Object.keys(outstanding.ageingSummary || {}).length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-3">
                        {/* Render ageing buckets when available */}
                      </div>
                    ) : (
                      <EmptyState
                        icon={Calendar}
                        title="No ageing records"
                        description="There are currently no outstanding invoices with ageing data."
                      />
                    )}
                  </DetailsSection>
                </div>
              )}

              {/* INVOICES */}
              {activeTab === 'invoices' && (
                <TabCard title="Sales Invoices" count={invoices.length}>
                  {invoices.length > 0 ? (
                    <div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                          <thead className="bg-white dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-bold">
                            <tr>
                              <th className="px-6 py-4">Invoice No</th>
                              <th className="px-6 py-4">Date</th>
                              <th className="px-6 py-4">Due Date</th>
                              <th className="px-6 py-4 text-right">Amount</th>
                              <th className="px-6 py-4 text-right">Pending</th>
                              <th className="px-6 py-4 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                            {paginate(invoices).map((inv, idx) => (
                              <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                                <td className="px-6 py-4 font-mono font-bold text-zinc-900 dark:text-[#E6E8EE]">{inv.invoiceNumber}</td>
                                <td className="px-6 py-4 font-medium text-zinc-600 dark:text-[#A0A6B5]">{inv.invoiceDate}</td>
                                <td className="px-6 py-4 font-medium text-zinc-600 dark:text-[#A0A6B5]">{inv.dueDate}</td>
                                <td className="px-6 py-4 font-bold text-zinc-900 dark:text-[#E6E8EE] text-right">{formatCurrency(inv.invoiceAmount)}</td>
                                <td className="px-6 py-4 font-bold text-rose-600 text-right">{formatCurrency(inv.pendingAmount)}</td>
                                <td className="px-6 py-4 text-center">
                                  <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${inv.status === 'PAID' ? 'bg-emerald-50 dark:bg-[#34C38F]/15 text-emerald-700 dark:text-[#34C38F] border-emerald-200 dark:border-[#34C38F]/30' : 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-700 dark:text-[#A0A6B5] border-zinc-200 dark:border-[#2A2F3D]'}`}>
                                    {inv.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <Pagination
                        page={page}
                        totalPages={Math.ceil(invoices.length / pageSize)}
                        totalElements={invoices.length}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
                        itemName="invoices"
                      />
                    </div>
                  ) : (
                    <EmptyState icon={FileText} title="No invoices found" description="This customer does not have any sales invoices yet." />
                  )}
                </TabCard>
              )}

              {/* RECEIPTS */}
              {activeTab === 'receipts' && (
                <TabCard title="Receipts">
                  {receipts.length > 0 ? (
                    <div className="p-3">Table goes here</div>
                  ) : (
                    <EmptyState icon={Receipt} title="No receipts found" description="There are no payment receipts recorded for this customer." />
                  )}
                </TabCard>
              )}

              {/* ORDERS */}
              {activeTab === 'orders' && (
                <TabCard title="Sales Orders">
                  {orders.length > 0 ? (
                    <div className="p-3">Table goes here</div>
                  ) : (
                    <EmptyState icon={ShoppingCart} title="No sales orders" description="There are no sales orders recorded for this customer." />
                  )}
                </TabCard>
              )}

              {/* CREDIT NOTES */}
              {activeTab === 'credit-notes' && (
                <TabCard title="Credit Notes">
                  {creditNotes.length > 0 ? (
                    <div className="p-3">Table goes here</div>
                  ) : (
                    <EmptyState icon={FileSearch} title="No credit notes" description="There are no credit notes recorded for this customer." />
                  )}
                </TabCard>
              )}

              {/* DEBIT NOTES */}
              {activeTab === 'debit-notes' && (
                <TabCard title="Debit Notes">
                  {debitNotes.length > 0 ? (
                    <div className="p-3">Table goes here</div>
                  ) : (
                    <EmptyState icon={FileCheck2} title="No debit notes" description="There are no debit notes recorded for this customer." />
                  )}
                </TabCard>
              )}

              {/* TRANSACTIONS */}
              {activeTab === 'transactions' && (
                <TabCard title="Recent Transactions">
                  {transactions.length > 0 ? (
                    <div>
                      <ul className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                        {paginate(transactions).map((tx, idx) => (
                          <li key={idx} className="p-6 hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors flex items-start gap-4">
                            <div className={`p-3 rounded-none border shadow-sm ${tx.transactionType === 'INVOICE' ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
                              {tx.transactionType === 'INVOICE' ? <FileText size={20} /> : <Receipt size={20} />}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="text-sm font-bold text-zinc-900">
                                    {tx.transactionType}{' '}
                                    <span className="font-mono bg-zinc-100 dark:bg-[#1D212C] px-1.5 py-0.5 rounded-lg text-xs ml-2 border border-zinc-200 dark:border-[#2A2F3D]">
                                      {tx.referenceNumber}
                                    </span>
                                  </p>
                                  <p className="text-xs font-semibold text-zinc-500 dark:text-[#A0A6B5] mt-1">{tx.date}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-base font-bold text-zinc-900 dark:text-[#E6E8EE]">{formatCurrency(tx.amount)}</p>
                                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-lg text-[11px] font-bold uppercase tracking-wider ${tx.status === 'DRAFT' ? 'bg-zinc-100 dark:bg-[#1D212C] text-zinc-600 dark:text-[#A0A6B5]' : 'bg-emerald-100 dark:bg-[#34C38F]/15 text-emerald-700 dark:text-[#34C38F]'}`}>
                                    {tx.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      <Pagination
                        page={page}
                        totalPages={Math.ceil(transactions.length / pageSize)}
                        totalElements={transactions.length}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
                        itemName="transactions"
                      />
                    </div>
                  ) : (
                    <EmptyState icon={ArrowRightLeft} title="No recent transactions" description="No transactions have been logged recently." />
                  )}
                </TabCard>
              )}

              {/* LEDGER */}
              {activeTab === 'ledger' && (
                <TabCard title="Account Ledger">
                  {ledgerEntries.length > 0 ? (
                    <div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                          <thead className="bg-white dark:bg-[#1D212C] border-b border-zinc-200 dark:border-[#2A2F3D] text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-bold">
                            <tr>
                              <th className="px-6 py-4">Date</th>
                              <th className="px-6 py-4">Voucher</th>
                              <th className="px-6 py-4">Reference</th>
                              <th className="px-6 py-4 text-right">Debit</th>
                              <th className="px-6 py-4 text-right">Credit</th>
                              <th className="px-6 py-4 text-right text-zinc-900 dark:text-[#E6E8EE]">Balance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100 dark:divide-[#2A2F3D]">
                            {paginate(ledgerEntries).map((entry, idx) => (
                              <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-[#222736] transition-colors">
                                <td className="px-6 py-4 font-medium text-zinc-600 dark:text-[#A0A6B5]">{entry.date}</td>
                                <td className="px-6 py-4 font-bold text-zinc-800 dark:text-[#E6E8EE]">{entry.voucherType}</td>
                                <td className="px-6 py-4 font-mono font-medium text-zinc-500 dark:text-[#A0A6B5]">{entry.voucherNumber}</td>
                                <td className="px-6 py-4 font-bold text-zinc-900 dark:text-[#E6E8EE] text-right">{entry.debit > 0 ? formatCurrency(entry.debit) : '–'}</td>
                                <td className="px-6 py-4 font-bold text-zinc-900 dark:text-[#E6E8EE] text-right">{entry.credit > 0 ? formatCurrency(entry.credit) : '–'}</td>
                                <td className="px-6 py-4 font-bold text-zinc-900 dark:text-[#E6E8EE] text-right bg-zinc-50/50 dark:bg-[#1D212C]">{formatCurrency(entry.balance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <Pagination
                        page={page}
                        totalPages={Math.ceil(ledgerEntries.length / pageSize)}
                        totalElements={ledgerEntries.length}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={(s) => { setPageSize(s); setPage(0); }}
                        itemName="ledger entries"
                      />
                    </div>
                  ) : (
                    <EmptyState icon={BookOpen} title="Ledger is empty" description="No ledger entries have been posted." />
                  )}
                </TabCard>
              )}

              {/* DOCUMENTS */}
              {activeTab === 'documents' && (
                <TabCard title="Documents">
                  <EmptyState icon={Download} title="No documents" description="There are no documents uploaded for this customer." />
                </TabCard>
              )}

              {/* AUDIT LOG */}
              {activeTab === 'audit' && (
                <TabCard title="Audit Log">
                  <div className="p-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="border border-zinc-200 dark:border-[#2A2F3D] rounded-none p-3 bg-zinc-50/50 dark:bg-[#1D212C]">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] mb-2 flex items-center gap-1.5">
                          <Plus size={13} /> Created Record
                        </p>
                        <div className="space-y-2.5">
                          <div>
                            <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] font-semibold mb-0.5">Created By</p>
                            <p className="text-xs font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE] bg-white dark:bg-[#161922] inline-block px-2 py-0.5 rounded border border-zinc-200 dark:border-[#2A2F3D]">
                              {customer.auditInformation?.createdBy || customer.createdBy || 'System'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] font-semibold mb-0.5">Created At</p>
                            <p className="text-xs font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                              {customer.auditInformation?.createdAt || customer.createdAt || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="border border-zinc-200 dark:border-[#2A2F3D] rounded-none p-3 bg-zinc-50/50 dark:bg-[#1D212C]">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-[#6B7184] mb-2 flex items-center gap-1.5">
                          <Edit2 size={13} /> Last Updated
                        </p>
                        <div className="space-y-2.5">
                          <div>
                            <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] font-semibold mb-0.5">Updated By</p>
                            <p className="text-xs font-mono font-semibold text-zinc-900 dark:text-[#E6E8EE] bg-white dark:bg-[#161922] inline-block px-2 py-0.5 rounded border border-zinc-200 dark:border-[#2A2F3D]">
                              {customer.auditInformation?.updatedBy || customer.updatedBy || 'System'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] font-semibold mb-0.5">Updated At</p>
                            <p className="text-xs font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                              {customer.auditInformation?.updatedAt || customer.updatedAt || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabCard>
              )}

            </div>
          </div>
        </div>
      </PageContainer>

      {/* Edit modal */}
      {isEditModalOpen && (
        <CustomerFormModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          initialData={customer}
          onSubmit={async (payload) => {
            try {
              await customersApi.update(payload);
              dispatch(addAlert({ type: 'success', message: 'Customer updated successfully' }));
              setIsEditModalOpen(false);
              fetchCustomer();
            } catch (err) {
              dispatch(addAlert({ type: 'error', message: err.response?.data?.message || 'Failed to update customer' }));
              throw err;
            }
          }}
        />
      )}
    </div>
  );
}
