import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  Target,
  FileText,
  Users,
} from 'lucide-react';
import { EmptyState, StatusBadge } from '../../../components/common';
import DetailsPageHeader from '../../../components/common/DetailsPageHeader';
import DetailsSummaryStrip from '../../../components/common/DetailsSummaryStrip';
import DetailsSection from '../../../components/common/DetailsSection';
import KeyValueGrid from '../../../components/common/KeyValueGrid';
import DetailsTabs from '../../../components/common/DetailsTabs';
import PageContainer from '../../../components/layout/PageContainer';
import DataTable from '../../../components/data-table';
import {
  useGetCrmAccountByIdQuery,
  useGetCrmContactsQuery,
  useGetCrmOpportunitiesQuery,
  useGetCrmQuotationsQuery,
} from '../../../api/sales-crm/crm.api';
import ContactFormModal from '../components/ContactFormModal';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';
import OpportunityFormModal from '../components/OpportunityFormModal';
import QuotationFormModal from '../components/QuotationFormModal';

export default function AccountDetailsPage() {
  const { id, companyId } = useParams();
  const navigate = useNavigate();
  const crmBase = companyId ? `/company/${companyId}/sales-crm` : '/sales-crm';

  const [activeTab, setActiveTab] = useState('contacts');
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isOppModalOpen, setIsOppModalOpen] = useState(false);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  const { data: accountRes, isLoading: isAccLoading, refetch: refetchAcc } = useGetCrmAccountByIdQuery({ id, companyId });
  const account = accountRes?.id
    ? accountRes
    : accountRes?.data?.id
    ? accountRes.data
    : accountRes?.data || null;

  const toArray = (res) => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.data?.content)) return res.data.content;
    return [];
  };

  const { data: contactsRes, refetch: refetchContacts } = useGetCrmContactsQuery({ accountId: id, companyId });
  const contacts = toArray(contactsRes);

  const { data: oppsRes } = useGetCrmOpportunitiesQuery({ accountId: id, companyId });
  const opportunities = toArray(oppsRes);

  const { data: quotesRes } = useGetCrmQuotationsQuery({ accountId: id, companyId });
  const quotations = toArray(quotesRes);

  if (isAccLoading) {
    return (
      <div className="flex flex-col min-h-full bg-[var(--color-bg)] min-w-0">
        <div className="bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 sm:px-6 py-3">
          <div className="w-full h-9 w-64 rounded bg-[var(--color-surface-2)] animate-pulse" />
        </div>
        <PageContainer maxWidth="w-full" className="gap-0">
          <div className="h-16 rounded-none bg-[var(--color-surface)] border border-[var(--color-border)] animate-pulse" />
          <div className="h-56 rounded-none bg-[var(--color-surface)] border border-[var(--color-border)] animate-pulse" />
        </PageContainer>
      </div>
    );
  }

  if (!account) {
    return (
      <PageContainer maxWidth="w-full" className="py-12">
        <EmptyState
          icon={Building2}
          title="Account record not found"
          description="The requested CRM account could not be found or may have been removed."
          action={
            <button
              type="button"
              onClick={() => navigate(`${crmBase}/accounts`)}
              className="btn-secondary text-xs h-8 px-3"
            >
              Return to Accounts
            </button>
          }
        />
      </PageContainer>
    );
  }

  const tabList = [
    { id: 'contacts', label: `Key Stakeholders & Contacts (${contacts.length})` },
    { id: 'deals', label: `Opportunities & Pipeline (${opportunities.length})` },
    { id: 'quotes', label: `Quotations (${quotations.length})` },
    { id: 'financials', label: 'Billing & Limits' },
  ];

  const contactColumns = [
    {
      id: 'firstName',
      label: 'Contact Name',
      render: (val, row) => (
        <div>
          <span className="font-semibold text-zinc-900 dark:text-white block">
            {row?.firstName || val} {row?.lastName || ''}
          </span>
          <span className="text-[11px] text-zinc-500">{row?.designation || 'Contact Person'}</span>
        </div>
      ),
    },
    {
      id: 'decisionRole',
      label: 'Role',
      render: (val, row) => (
        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-100 dark:bg-[#1C202B] text-zinc-700 dark:text-[#E6E8EE]">
          {(row?.decisionMakerRole || row?.decisionRole || val || 'DECISION_MAKER').replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      id: 'email',
      label: 'Email & Phone',
      render: (val, row) => (
        <div className="text-xs space-y-0.5">
          <span className="text-zinc-700 dark:text-[#A0A6B5] block">{row?.email || val || '-'}</span>
          <span className="font-mono text-zinc-500 text-[11px]">{row?.phone || 'N/A'}</span>
        </div>
      ),
    },
  ];

  const oppColumns = [
    {
      id: 'title',
      label: 'Deal Title',
      render: (val, row) => (
        <span className="font-semibold text-zinc-900 dark:text-white text-xs">
          {row?.title || val}
        </span>
      ),
    },
    {
      id: 'stageName',
      label: 'Stage',
      render: (val, row) => (
        <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary">
          {row?.stageName || val || 'Pipeline Stage'}
        </span>
      ),
    },
    {
      id: 'dealValue',
      label: 'Deal Value',
      render: (val, row) => (
        <span className="font-mono font-semibold text-zinc-900 dark:text-white text-xs">
          ₹{Number(row?.dealValue ?? val ?? 0).toLocaleString('en-IN')}
        </span>
      ),
    },
  ];

  const totalPipelineValue = opportunities.reduce(
    (sum, opp) => sum + Number(opp?.dealValue || 0),
    0
  );

  const summaryItems = [
    { label: 'Contacts', value: contacts.length },
    { label: 'Open Deals', value: opportunities.length },
    {
      label: 'Pipeline Value',
      value: `₹${totalPipelineValue.toLocaleString('en-IN')}`,
      variant: totalPipelineValue > 0 ? 'info' : 'default',
    },
    { label: 'Quotations', value: quotations.length },
    {
      label: 'Credit Limit',
      value: `₹${Number(account.creditLimit || 0).toLocaleString('en-IN')}`,
      hint: account.paymentTerms || 'NET_30',
    },
  ];

  const headerMetadata = [
    { icon: Building2, label: account.industry || 'Commercial Enterprise' },
    { label: `Tier: ${account.accountTier || 'SMB'}` },
    ...(account.gstin ? [{ label: `GSTIN: ${account.gstin}` }] : []),
    ...(account.pan ? [{ label: `PAN: ${account.pan}` }] : []),
  ];

  const headerActions = [
    { label: 'Add Contact', icon: Users, variant: 'secondary', onClick: () => setIsContactModalOpen(true) },
    { label: 'New Deal', icon: Target, variant: 'secondary', onClick: () => setIsOppModalOpen(true) },
    { label: 'Create Quote', icon: FileText, variant: 'primary', onClick: () => setIsQuoteModalOpen(true) },
  ];

  return (
    <div className="flex flex-col h-full min-h-full bg-[var(--color-surface)] min-w-0">
      <DetailsPageHeader
        onBack={() => navigate(`${crmBase}/accounts`)}
        title={account.accountName || account.name}
        badge={{ status: account.status || 'ACTIVE' }}
        metadata={headerMetadata}
        actions={headerActions}
        bottomSlot={<DetailsTabs tabs={tabList} activeTab={activeTab} onChange={setActiveTab} />}
      />

      <PageContainer maxWidth="w-full" className="gap-0 flex-1 flex flex-col min-h-0 p-0">
        <DetailsSummaryStrip items={summaryItems} />

        {activeTab === 'contacts' && (
          <DetailsSection
            title="Key Stakeholders & Contacts"
            icon={Users}
            noPadding
            className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-b-0"
            action={
              <button
                type="button"
                onClick={() => setIsContactModalOpen(true)}
                className="btn-secondary text-xs h-7 px-2.5"
              >
                Add Contact
              </button>
            }
          >
            <DataTable
              data={contacts}
              columns={contactColumns}
              isLoading={false}
              emptyMessage="No contacts added yet"
              emptyDescription="Add a key stakeholder or contact person for this account."
              className="border-0 shadow-none rounded-none"
            />
          </DetailsSection>
        )}

        {activeTab === 'deals' && (
          <DetailsSection
            title="Opportunities & Pipeline"
            icon={Target}
            noPadding
            className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-b-0"
            action={
              <button
                type="button"
                onClick={() => setIsOppModalOpen(true)}
                className="btn-secondary text-xs h-7 px-2.5"
              >
                New Deal
              </button>
            }
          >
            <DataTable
              data={opportunities}
              columns={oppColumns}
              isLoading={false}
              emptyMessage="No opportunities yet"
              emptyDescription="Create a deal to track pipeline value for this account."
              className="border-0 shadow-none rounded-none"
            />
          </DetailsSection>
        )}

        {activeTab === 'quotes' && (
          <DetailsSection
            title="Quotations"
            icon={FileText}
            noPadding={quotations.length > 0}
            className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-b-0"
            action={
              <button
                type="button"
                onClick={() => setIsQuoteModalOpen(true)}
                className="btn-secondary text-xs h-7 px-2.5"
              >
                Create Quote
              </button>
            }
          >
            {quotations.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)] py-6 text-center">
                No quotations generated for this account yet.
              </p>
            ) : (
              <div className="w-full overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/50 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                      <th className="px-4 py-2">Quotation</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)] text-xs">
                    {quotations.map((q) => (
                      <tr key={q.id} className="hover:bg-[var(--color-surface-2)]/40 transition-colors">
                        <td className="px-4 py-2 font-medium text-[var(--color-text-primary)]">
                          {q.quotationNumber || q.title}
                        </td>
                        <td className="px-4 py-2">
                          <StatusBadge status={q.status || 'DRAFT'} />
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-semibold text-[var(--color-primary)]">
                          ₹{(q.totalAmount || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DetailsSection>
        )}

        {activeTab === 'financials' && (
          <DetailsSection
            title="Billing, Credit & Account Profile"
            icon={CreditCard}
            className="flex-1 rounded-none border-x-0 border-b-0"
          >
            <KeyValueGrid
              items={[
                { label: 'Account Tier', value: account.accountTier || 'SMB' },
                { label: 'Industry', value: account.industry },
                {
                  label: 'Assigned Credit Limit',
                  value: `₹${Number(account.creditLimit || 0).toLocaleString('en-IN')}`,
                  mono: true,
                },
                { label: 'Payment Terms', value: account.paymentTerms || 'NET_30' },
                { label: 'Created By', value: resolveAuditActor(account, 'created', 'System') },
                { label: 'Created At', value: resolveAuditTimestamp(account, 'created', '—') },
                { label: 'Updated By', value: resolveAuditActor(account, 'updated', 'System') },
                { label: 'Updated At', value: resolveAuditTimestamp(account, 'updated', '—') },
                { label: 'GSTIN', value: account.gstin, mono: true },
                { label: 'PAN', value: account.pan, mono: true },
                { label: 'Phone', value: account.phone, mono: true },
                { label: 'Email', value: account.email },
                { label: 'Website', value: account.website },
                { label: 'Billing Address', value: account.billingAddress || account.address },
              ]}
            />
          </DetailsSection>
        )}

        {/* Modals */}
      </PageContainer>

      <ContactFormModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        companyId={companyId}
        accountId={id}
        onSuccess={() => refetchContacts()}
      />

      <OpportunityFormModal
        isOpen={isOppModalOpen}
        onClose={() => setIsOppModalOpen(false)}
        companyId={companyId}
        initialAccountId={id}
        onSuccess={() => refetchAcc()}
      />

      <QuotationFormModal
        isOpen={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        companyId={companyId}
        accounts={[account]}
        opportunities={opportunities}
        onSuccess={() => refetchAcc()}
      />
    </div>
  );
}

