import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Printer, Download, FileText,
  Layers, FolderTree, History, Activity, Wallet,
  Hash, Edit2, Network, ArrowRightLeft
} from 'lucide-react';
import { useApiQuery, useApiMutation } from '../../../hooks/useApi';
import { accountGroupsApi } from '../../../api/account/accountGroups';
import Modal from '../../../components/common/Modal';
import AccountGroupForm from '../components/AccountGroupForm';
import ErrorState from '../../../components/common/ErrorState';
import { PageLoader } from '../../../components/common/SkeletonLoader';
import EmptyState from '../../../components/common/EmptyState';
import { useRoutePath } from '../../../hooks/useRoutePath';
import DetailsPageHeader from '../../../components/common/DetailsPageHeader';
import DetailsSummaryStrip from '../../../components/common/DetailsSummaryStrip';
import DetailsSection from '../../../components/common/DetailsSection';
import KeyValueGrid from '../../../components/common/KeyValueGrid';
import DetailsTabs from '../../../components/common/DetailsTabs';
import StatusBadge from '../../../components/common/StatusBadge';
import PageContainer from '../../../components/layout/PageContainer';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';

export default function AccountGroupDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { buildPath } = useRoutePath();
  const [activeTab, setActiveTab] = useState('overview');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const { data: response, isLoading, error, refetch } = useApiQuery(
    accountGroupsApi.getById,
    id,
    { enabled: !!id }
  );

  const group = response?.data || response;

  const updateMutation = useApiMutation(accountGroupsApi.update, {
    onSuccess: () => {
      setIsEditModalOpen(false);
      refetch();
    }
  });

  if (isLoading) {
    return <PageLoader message="Loading account group details..." />;
  }

  if (error || !group) {
    return (
      <ErrorState 
        title="Account Group Not Found" 
        message={error?.message || "The requested account group could not be found or you do not have permission to view it."} 
        onRetry={refetch} 
      />
    );
  }

  const handleEditSubmit = async (payload) => {
    await updateMutation.mutateAsync({ id, data: payload });
  };

  const handlePrint = () => window.print();
  const handleExport = () => window.print();

  const TABS = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'ledgers', label: 'Ledger Accounts', icon: Wallet },
    { id: 'children', label: 'Child Groups', icon: FolderTree },
    { id: 'transactions', label: 'Transactions', icon: Activity },
    { id: 'journals', label: 'Journal Entries', icon: FileText },
    { id: 'hierarchy', label: 'Hierarchy', icon: Network },
    { id: 'audit', label: 'Audit Log', icon: History }
  ];

  const fmt = (n) => (n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const summaryItems = [
    {
      label: 'Net Balance',
      value: `₹${fmt(Math.abs(group.netBalance || 0))}`,
      variant: (group.netBalance || 0) < 0 ? 'success' : 'danger',
      hint: (group.netBalance || 0) < 0 ? 'Credit (Cr)' : 'Debit (Dr)',
    },
    { label: 'Opening Balance', value: `₹${fmt(Math.abs(group.openingBalance || 0))}` },
    { label: 'Total Debit', value: `₹${fmt(group.totalDebit || 0)}`, variant: 'danger' },
    { label: 'Total Credit', value: `₹${fmt(group.totalCredit || 0)}`, variant: 'success' },
    {
      label: 'Child / Ledgers',
      value: `${group.totalChildGroups || 0} / ${group.totalLedgers || 0}`,
      hint: `Active: ${group.activeLedgerCount ?? group.totalLedgers ?? 0}`,
    },
  ];

  const headerActions = [
    {
      label: 'Edit Group',
      icon: Edit2,
      variant: 'secondary',
      permission: { module: 'ACCOUNT_GROUPS', action: 'UPDATE', behavior: 'disable' },
      onClick: () => setIsEditModalOpen(true),
    },
    { label: 'Print', icon: Printer, variant: 'secondary', collapseBelowMd: true, onClick: handlePrint },
    { label: 'Export PDF', icon: Download, variant: 'primary', collapseBelowMd: true, onClick: handleExport },
  ];

  const headerMetadata = [
    { icon: Hash, label: group.code || 'N/A' },
    { icon: Layers, label: group.categoryName || 'No Category' },
    { icon: FolderTree, label: `Parent: ${group.parentGroupName || 'Root'}` },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-full pb-0 bg-[var(--color-surface)]">
      <DetailsPageHeader
        onBack={() => navigate(buildPath('/accounts/masters/account-groups'))}
        title={group.name}
        badge={{ isActive: !group.deleted }}
        metadata={headerMetadata}
        actions={headerActions}
        bottomSlot={<DetailsTabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />}
      />

      <PageContainer maxWidth="w-full" className="gap-0 flex-1">
        <DetailsSummaryStrip items={summaryItems} />

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <DetailsSection title="Group & Hierarchy Profile" icon={Layers} className="flex-1">
            <KeyValueGrid
              items={[
                { label: 'Group Code', value: group.code, mono: true },
                { label: 'Group Name', value: group.name },
                { label: 'Status', value: group.deleted ? 'Deleted' : 'Active' },
                { label: 'Hierarchy Level', value: group.levelDepth ?? group.level ?? 1 },
                { label: 'Category Name', value: group.categoryName },
                { label: 'Category Type', value: group.categoryType },
                { label: 'Parent Group', value: group.parentGroupName || 'Root' },
                { label: 'Parent Group Code', value: group.parentGroupCode, mono: true },
                {
                  label: 'Closing Balance',
                  value: `₹${fmt(Math.abs(group.closingBalance ?? group.netBalance ?? 0))}`,
                  mono: true,
                },
                { label: 'Description', value: group.description },
              ]}
            />
          </DetailsSection>
        )}

        {/* LEDGER ACCOUNTS TAB */}
        {activeTab === 'ledgers' && (
          <DetailsSection
            title="Ledger Accounts"
            icon={Wallet}
            className="flex-1"
            noPadding={Boolean(group.ledgerAccounts?.length)}
            action={
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                {group.ledgerAccounts?.length || 0} Total
              </span>
            }
          >
            {group.ledgerAccounts && group.ledgerAccounts.length > 0 ? (
              <div className="erp-table-container">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[var(--color-surface-2)]/60 border-b border-[var(--color-border)] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-2">Ledger Code</th>
                      <th className="px-4 py-2">Ledger Name</th>
                      <th className="px-4 py-2 text-right">Opening Balance</th>
                      <th className="px-4 py-2 text-right">Current Balance</th>
                      <th className="px-4 py-2 text-right">Closing Balance</th>
                      <th className="px-4 py-2 text-center">Status</th>
                      <th className="px-4 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {group.ledgerAccounts.map((ledger) => (
                      <tr key={ledger.id} className="hover:bg-[var(--color-surface-2)]/40 transition-colors">
                        <td className="px-4 py-2 font-mono text-[var(--color-text-muted)]">{ledger.code}</td>
                        <td className="px-4 py-2 font-medium text-[var(--color-text-primary)]">{ledger.name}</td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums text-[var(--color-text-primary)]">
                          ₹{fmt(Math.abs(ledger.openingBalance || 0))}
                        </td>
                        <td className={`px-4 py-2 text-right font-mono font-semibold tabular-nums ${(ledger.currentBalance || 0) < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          ₹{fmt(Math.abs(ledger.currentBalance || 0))}
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-semibold tabular-nums text-[var(--color-text-primary)]">
                          ₹{fmt(Math.abs(ledger.closingBalance || 0))}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <StatusBadge isActive={ledger.isActive !== false} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(buildPath(`/accounts/masters/ledgers/${ledger.id}`))}
                            className="text-[var(--color-primary)] font-semibold hover:underline text-xs"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={Wallet} title="No Ledger Accounts" description="There are no ledger accounts associated with this group." />
            )}
          </DetailsSection>
        )}

        {/* CHILD GROUPS TAB */}
        {activeTab === 'children' && (
          <DetailsSection
            title="Child Groups"
            icon={FolderTree}
            className="flex-1"
            noPadding={Boolean(group.childGroups?.length)}
            action={
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                {group.childGroups?.length || 0} Total
              </span>
            }
          >
            {group.childGroups && group.childGroups.length > 0 ? (
              <div className="erp-table-container">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[var(--color-surface-2)]/60 border-b border-[var(--color-border)] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-2">Group Code</th>
                      <th className="px-4 py-2">Group Name</th>
                      <th className="px-4 py-2 text-center">Total Ledgers</th>
                      <th className="px-4 py-2 text-right">Total Balance</th>
                      <th className="px-4 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {group.childGroups.map((child) => (
                      <tr key={child.id} className="hover:bg-[var(--color-surface-2)]/40 transition-colors">
                        <td className="px-4 py-2 font-mono text-[var(--color-text-muted)]">{child.code}</td>
                        <td className="px-4 py-2 font-medium text-[var(--color-text-primary)]">{child.name}</td>
                        <td className="px-4 py-2 text-center font-semibold text-[var(--color-text-secondary)]">{child.totalLedgers || 0}</td>
                        <td className={`px-4 py-2 text-right font-mono font-semibold tabular-nums ${(child.netBalance || 0) < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          ₹{fmt(Math.abs(child.netBalance || 0))}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => navigate(buildPath(`/accounts/masters/account-groups/${child.id}`))}
                            className="text-[var(--color-primary)] font-semibold hover:underline text-xs"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={FolderTree} title="No Child Groups" description="This group does not have any sub-groups." />
            )}
          </DetailsSection>
        )}

        {/* TRANSACTIONS TAB */}
        {activeTab === 'transactions' && (
          <DetailsSection
            title="Recent Transactions"
            icon={Activity}
            className="flex-1"
            action={
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                {group.transactions?.length || 0} Total
              </span>
            }
          >
            {group.transactions && group.transactions.length > 0 ? (
              <div className="relative border-l-2 border-[var(--color-border)] ml-3 space-y-0">
                {group.transactions.map((txn, idx) => (
                  <div key={idx} className="relative pl-5">
                    <div className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-[var(--color-surface)] border-2 border-[var(--color-primary)]" />
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[var(--color-text-primary)]">
                        {txn.voucherType || 'Transaction'}{' '}
                        <span className="text-[var(--color-text-muted)] font-mono font-normal ml-1">{txn.voucherNumber}</span>
                      </h4>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {txn.date ? new Date(txn.date).toLocaleDateString() : '-'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{txn.ledgerName || 'Unknown Ledger'}</p>
                    <div className="flex gap-2 mt-1.5">
                      {txn.debit > 0 && (
                        <span className="text-xs font-semibold px-2 py-0.5 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded border border-rose-200 dark:border-rose-800/60">
                          Dr: ₹{fmt(txn.debit)}
                        </span>
                      )}
                      {txn.credit > 0 && (
                        <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded border border-emerald-200 dark:border-emerald-800/60">
                          Cr: ₹{fmt(txn.credit)}
                        </span>
                      )}
                    </div>
                    {txn.remarks && (
                      <p className="text-xs text-[var(--color-text-muted)] bg-[var(--color-surface-2)]/50 px-3 py-2 rounded border border-[var(--color-border)] mt-2">
                        {txn.remarks}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Activity} title="No Recent Transactions" description="There are no recent transactions associated with this group." />
            )}
          </DetailsSection>
        )}

        {/* JOURNAL ENTRIES TAB */}
        {activeTab === 'journals' && (
          <DetailsSection
            title="Journal Entries"
            icon={FileText}
            className="flex-1"
            noPadding={Boolean(group.journalEntries?.length)}
            action={
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                {group.journalEntries?.length || 0} Total
              </span>
            }
          >
            {group.journalEntries && group.journalEntries.length > 0 ? (
              <div className="erp-table-container">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-[var(--color-surface-2)]/60 border-b border-[var(--color-border)] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-2">Date</th>
                      <th className="px-4 py-2">Voucher Number</th>
                      <th className="px-4 py-2">Type</th>
                      <th className="px-4 py-2 text-right">Debit</th>
                      <th className="px-4 py-2 text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {group.journalEntries.map((je, idx) => (
                      <tr key={idx} className="hover:bg-[var(--color-surface-2)]/40 transition-colors">
                        <td className="px-4 py-2 text-[var(--color-text-muted)]">
                          {je.transactionDate ? new Date(je.transactionDate).toLocaleDateString() : '-'}
                        </td>
                        <td className="px-4 py-2 font-mono font-semibold text-[var(--color-text-primary)]">{je.voucherNumber}</td>
                        <td className="px-4 py-2 text-[var(--color-text-secondary)]">{je.voucherType}</td>
                        <td className="px-4 py-2 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">₹{fmt(je.debit || 0)}</td>
                        <td className="px-4 py-2 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">₹{fmt(je.credit || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={FileText} title="No Journal Entries" description="There are no journal entries found for this group." />
            )}
          </DetailsSection>
        )}

        {/* HIERARCHY TAB */}
        {activeTab === 'hierarchy' && (
          <DetailsSection title="Group Hierarchy" icon={Network} className="flex-1">
            <div className="flex flex-col items-center max-w-lg mx-auto py-2">
              {group.parentGroupName && (
                <>
                  <div
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 w-full text-center p-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)]/50 cursor-pointer hover:border-[var(--color-primary)] transition-colors"
                    onClick={() => group.parentGroupId && navigate(buildPath(`/accounts/masters/account-groups/${group.parentGroupId}`))}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (group.parentGroupId) navigate(buildPath(`/accounts/masters/account-groups/${group.parentGroupId}`));
                      }
                    }}
                  >
                    <p className="text-[11px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-0.5">Parent Group</p>
                    <p className="font-semibold text-[var(--color-text-primary)] text-sm">{group.parentGroupName}</p>
                  </div>
                  <div className="h-6 border-l-2 border-dashed border-[var(--color-border)] my-1" />
                </>
              )}

              <div className="w-full text-center p-3.5 rounded-none border-2 border-[var(--color-primary)] bg-[var(--color-surface)]">
                <p className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider mb-0.5">
                  Current Group (Level {group.levelDepth ?? group.level ?? 1})
                </p>
                <p className="font-semibold text-[var(--color-text-primary)] text-base">{group.name}</p>
                <p className="text-xs font-mono text-[var(--color-text-muted)] mt-0.5">{group.code}</p>
              </div>

              {group.childGroups && group.childGroups.length > 0 && (
                <>
                  <div className="h-6 border-l-2 border-dashed border-[var(--color-border)] my-1" />
                  <div className="flex gap-3 justify-center flex-wrap w-full">
                    {group.childGroups.map((child) => (
                      <div
                        key={child.id}
                        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 w-40 text-center p-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer hover:border-[var(--color-primary)] transition-colors"
                        onClick={() => navigate(buildPath(`/accounts/masters/account-groups/${child.id}`))}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(buildPath(`/accounts/masters/account-groups/${child.id}`));
                          }
                        }}
                      >
                        <p className="font-semibold text-[var(--color-text-primary)] text-xs truncate" title={child.name}>{child.name}</p>
                        <p className="text-[11px] font-mono text-[var(--color-text-muted)] mt-0.5">{child.code}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </DetailsSection>
        )}

        {/* AUDIT LOG TAB */}
        {activeTab === 'audit' && (
          <DetailsSection title="Audit Trail" icon={ArrowRightLeft} className="flex-1">
            <KeyValueGrid
              items={[
                { label: 'Created By', value: resolveAuditActor(group, 'created', 'System'), mono: false },
                { label: 'Created At', value: resolveAuditTimestamp(group, 'created', '-') },
                { label: 'Updated By', value: resolveAuditActor(group, 'updated', 'System'), mono: false },
                { label: 'Updated At', value: resolveAuditTimestamp(group, 'updated', '-') },
              ]}
            />
          </DetailsSection>
        )}
      </PageContainer>

      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Account Group" size="md">
        <AccountGroupForm 
          initialData={group}
          onSubmit={handleEditSubmit} 
          onCancel={() => setIsEditModalOpen(false)} 
          isLoading={updateMutation.isLoading}
        />
      </Modal>
    </div>
  );
}
