import React, { useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, Eye, Copy, Check } from 'lucide-react';
import PageHeader from '../../../components/common/PageHeader';
import DataTable from '../../../components/data-table';
import { extractPaginationMeta } from '../../../utils/paginationHelper';
import { Modal } from '../../../components/common';
import HrStatusBadge from '../components/HrStatusBadge';
import { useGetHrmsAuditLogsQuery, useGetHrmsAuditLogByIdQuery } from '../../../api/hr';

const MODULE_OPTIONS = [
  { value: 'EMPLOYEES', label: 'Employees' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'LEAVE', label: 'Leave' },
  { value: 'PAYROLL', label: 'Payroll' },
  { value: 'RECRUITMENT', label: 'Recruitment' },
];

const ACTION_OPTIONS = [
  { value: 'CREATE', label: 'Create' },
  { value: 'UPDATE', label: 'Update' },
  { value: 'DELETE', label: 'Delete' },
  { value: 'APPROVE', label: 'Approve' },
  { value: 'REJECT', label: 'Reject' },
  { value: 'FINALIZE', label: 'Finalize' },
];

export default function HrAuditLogsPage() {
  const { companyId } = useParams();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [moduleName, setModuleName] = useState('');
  const [entityName, setEntityName] = useState('');
  const [actionType, setActionType] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [viewMode, setViewMode] = useState('formatted'); // 'formatted' | 'raw'
  const [hideEmpty, setHideEmpty] = useState(true);
  const [copied, setCopied] = useState(false);

  const { data: logsRes, isLoading, isFetching, refetch } = useGetHrmsAuditLogsQuery({
    companyId,
    page,
    size,
    moduleName: moduleName || undefined,
    entityName: entityName || undefined,
    actionType: actionType || undefined,
  });

  const { data: detailRes } = useGetHrmsAuditLogByIdQuery(
    { id: selectedId, companyId },
    { skip: !selectedId }
  );

  const rows = Array.isArray(logsRes)
    ? logsRes
    : Array.isArray(logsRes?.data)
      ? logsRes.data
      : [];
  const { totalElements, totalPages } = extractPaginationMeta(logsRes, rows.length, size);
  const detail = detailRes?.data || detailRes;

  const handleResetFilters = () => {
    setModuleName('');
    setEntityName('');
    setActionType('');
    setPage(1);
  };

  const toolbarFilters = useMemo(() => [
    {
      id: 'moduleName',
      label: 'Module',
      type: 'select',
      placeholder: 'All Modules',
      options: MODULE_OPTIONS,
    },
    {
      id: 'actionType',
      label: 'Action',
      type: 'select',
      placeholder: 'All Actions',
      options: ACTION_OPTIONS,
    },
  ], []);

  const handleFilterChange = (key, val) => {
    if (key === 'moduleName') setModuleName(val || '');
    else if (key === 'actionType') setActionType(val || '');
    setPage(1);
  };

  const renderExpandedRow = (row) => (
    <div className="p-4 bg-zinc-50/70 dark:bg-[#161922] border-t border-zinc-100 dark:border-[#2A2F3D] grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Timestamp</span>
        <p className="font-mono text-zinc-900 dark:text-[#E6E8EE] mt-0.5">
          {row.performedAt ? String(row.performedAt).slice(0, 19).replace('T', ' ') : '-'}
        </p>
      </div>
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Module / Entity</span>
        <p className="font-semibold text-zinc-900 dark:text-[#E6E8EE] mt-0.5">
          {row.moduleName || '-'} / {row.entityName || '-'}
        </p>
      </div>
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Full Entity ID</span>
        <p className="font-mono text-zinc-700 dark:text-[#A0A6B5] break-all mt-0.5">{row.entityId || '-'}</p>
      </div>
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">Full Actor ID</span>
        <p className="font-mono text-zinc-700 dark:text-[#A0A6B5] break-all mt-0.5">{row.actorUserId || '-'}</p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-zinc-50/50 dark:bg-[#0F1117] animate-in fade-in min-w-0 min-h-0">
      <PageHeader
        title="HRMS Audit Logs"
        description="Read-only compliance audit trail of HR, Leave, Attendance, and Payroll mutations."
        icon={ShieldCheck}
      />

      <div className="flex-1 overflow-hidden flex flex-col min-h-0 min-w-0">
        <DataTable
          title="Audit Trail"
          data={rows}
          rowKey="id"
          loading={isLoading}
          isRefreshing={isFetching}
          onRefresh={refetch}
          onReset={handleResetFilters}
          onResetFilters={handleResetFilters}
          searchable
          searchValue={entityName}
          searchPlaceholder="Filter by entity name (e.g. employees, PAYROLL_RUN)..."
          onSearchChange={(val) => { setEntityName(val); setPage(1); }}
          filters={toolbarFilters}
          filterValues={{ moduleName, actionType }}
          onFilterChange={handleFilterChange}
          expandedRowId={expandedRowId}
          onToggleExpand={(id) => setExpandedRowId(expandedRowId === id ? null : id)}
          renderExpandedRow={renderExpandedRow}
          itemName="audit logs"
          emptyMessage="No audit logs found"
          emptyDescription="Try adjusting your filters or wait for HR, Leave, Attendance, or Payroll activity."
          pageIndexBase={1}
          pagination={{ page, pageSize: size, totalElements, totalPages }}
          onPageChange={setPage}
          onPageSizeChange={(s) => { setSize(s); setPage(1); }}
          rowActions={[
            {
              key: 'view',
              label: 'View Details',
              icon: Eye,
              onClick: (row) => setSelectedId(row.id),
              tooltip: 'Inspect Audit Log Payload',
              className: 'hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40',
            },
          ]}
          columns={[
            { id: 'performedAt', label: 'Timestamp', sortable: true, render: (v) => <span className="font-mono text-xs text-zinc-700 dark:text-[#A0A6B5]">{v ? String(v).slice(0, 19).replace('T', ' ') : '-'}</span> },
            { id: 'moduleName', label: 'Module', render: (v) => <span className="font-semibold text-zinc-900 dark:text-[#E6E8EE]">{v || '-'}</span> },
            { id: 'entityName', label: 'Entity', render: (v) => <span className="text-zinc-700 dark:text-[#A0A6B5]">{v || '-'}</span> },
            { id: 'actionType', label: 'Action', render: (v) => <HrStatusBadge status={v} /> },
            {
              id: 'entityId',
              label: 'Entity ID',
              render: (v) => v ? (
                <span title={String(v)} className="font-mono text-xs bg-zinc-100 dark:bg-[#1D212C] px-2 py-0.5 rounded text-zinc-700 dark:text-[#E6E8EE] border border-zinc-200/60 dark:border-[#2A2F3D]">
                  {String(v).slice(0, 8)}
                </span>
              ) : '-',
            },
            {
              id: 'actorUserId',
              label: 'Actor ID',
              render: (v) => v ? (
                <span title={String(v)} className="font-mono text-xs bg-zinc-100 dark:bg-[#1D212C] px-2 py-0.5 rounded text-zinc-700 dark:text-[#E6E8EE] border border-zinc-200/60 dark:border-[#2A2F3D]">
                  {String(v).slice(0, 8)}
                </span>
              ) : '-',
            },
          ]}
        />
      </div>

      <Modal
        isOpen={Boolean(selectedId)}
        onClose={() => { setSelectedId(null); setViewMode('formatted'); setCopied(false); }}
        title="Audit Log Details"
        maxWidth="max-w-3xl"
      >
        {detail && (() => {
          const oldObj = detail.oldValue && typeof detail.oldValue === 'object' ? detail.oldValue : null;
          const newObj = detail.newValue && typeof detail.newValue === 'object' ? detail.newValue : null;
          const formatLabel = (k) =>
            k
              .replace(/([A-Z])/g, ' $1')
              .replace(/_/g, ' ')
              .replace(/^./, (s) => s.toUpperCase())
              .replace(/\b(Id|Pan|Uan|Ifsc|Esic|Ip|Ot|Pf|Esi|Pt|Tds|Lwf)\b/gi, (m) => m.toUpperCase())
              .trim();
          const formatVal = (v) => {
            if (v === null || v === undefined || v === '') return null;
            if (typeof v === 'boolean') return v ? 'Yes' : 'No';
            if (typeof v === 'object') return JSON.stringify(v);
            if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(v)) {
              const d = new Date(v);
              return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
            }
            return String(v);
          };
          const norm = (v) => (v === null || v === undefined || v === '' ? null : v);
          const isDeleteOnly = Boolean(oldObj && !newObj);
          const isCreateOnly = Boolean(!oldObj && newObj);
          const allKeys = Array.from(new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]));
          const rowsDiff = allKeys
            .map((key) => {
              const oRaw = norm(oldObj ? oldObj[key] : undefined);
              const nRaw = norm(newObj ? newObj[key] : undefined);
              const bothEmpty = oRaw === null && nRaw === null;
              const changed = !bothEmpty && JSON.stringify(oRaw) !== JSON.stringify(nRaw);
              return { key, oRaw, nRaw, changed, bothEmpty };
            })
            .sort((a, b) => Number(b.changed) - Number(a.changed) || Number(a.bothEmpty) - Number(b.bothEmpty) || a.key.localeCompare(b.key));
          const changedCount = rowsDiff.filter((r) => r.changed).length;
          const visibleRows = hideEmpty ? rowsDiff.filter((r) => !r.bothEmpty) : rowsDiff;

          const handleCopyJson = () => {
            navigator.clipboard?.writeText(JSON.stringify({ oldValue: detail.oldValue ?? null, newValue: detail.newValue ?? null }, null, 2));
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          };

          return (
            <div className="space-y-4 text-xs">
              {/* Metadata summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-lg bg-[var(--color-surface-2)]/60 border border-[var(--color-border)]">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-0.5">Module / Entity</span>
                  <span className="font-semibold text-[var(--color-text-primary)] truncate block">{detail.moduleName || '-'} / {detail.entityName || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-0.5">Action</span>
                  <HrStatusBadge status={detail.actionType} />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-0.5">Entity ID</span>
                  <span className="font-mono text-[var(--color-text-primary)] truncate block" title={detail.entityId}>{detail.entityId || '-'}</span>
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-0.5">IP Address</span>
                  <span className="font-mono text-[var(--color-text-primary)] truncate block">{detail.ipAddress || '-'}</span>
                </div>
              </div>

              {/* View toggle & copy */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
                  <span className="tabular-nums">{visibleRows.length} of {rowsDiff.length} fields</span>
                  {changedCount > 0 && (
                    <span className={`px-2 py-0.5 rounded-full font-semibold border ${
                      isDeleteOnly
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/70 dark:border-rose-800/50'
                        : isCreateOnly
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/50'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/50'
                    }`}>
                      {isDeleteOnly ? `${changedCount} removed` : isCreateOnly ? `${changedCount} added` : `${changedCount} changed`}
                    </span>
                  )}
                  {viewMode === 'formatted' && (
                    <label className="inline-flex items-center gap-1.5 ml-1 cursor-pointer select-none text-[11px] text-[var(--color-text-secondary)]">
                      <input
                        type="checkbox"
                        checked={hideEmpty}
                        onChange={(e) => setHideEmpty(e.target.checked)}
                        className="rounded border-[var(--color-border)] accent-[var(--color-primary)] cursor-pointer"
                      />
                      Hide empty
                    </label>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('formatted')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer outline-none ${
                        viewMode === 'formatted'
                          ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-2xs'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      Formatted
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('raw')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer outline-none ${
                        viewMode === 'raw'
                          ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-2xs'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      Raw JSON
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="btn-secondary h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer"
                  >
                    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {viewMode === 'formatted' && (oldObj || newObj) ? (
                <div className="w-full max-w-full min-w-0 border border-[var(--color-border)] rounded-lg overflow-auto touch-scroll max-h-[55vh]">
                  <table className="w-full min-w-[560px] text-left border-collapse text-xs">
                    <thead className="bg-[var(--color-surface-2)] sticky top-0 z-10 border-b border-[var(--color-border)]">
                      <tr className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                        <th className="px-3.5 py-2.5 w-1/3">Field</th>
                        {!isCreateOnly && <th className="px-3.5 py-2.5">{isDeleteOnly ? 'Deleted Value' : 'Old Value'}</th>}
                        {!isDeleteOnly && <th className="px-3.5 py-2.5">{isCreateOnly ? 'Value' : 'New Value'}</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]/70">
                      {visibleRows.map(({ key, oRaw, nRaw, changed }) => {
                        const oText = formatVal(oRaw);
                        const nText = formatVal(nRaw);
                        return (
                          <tr
                            key={key}
                            className={
                              !changed
                                ? 'bg-[var(--color-surface)]'
                                : isDeleteOnly
                                ? 'bg-rose-50/30 dark:bg-rose-950/15'
                                : isCreateOnly
                                ? 'bg-emerald-50/30 dark:bg-emerald-950/15'
                                : 'bg-amber-50/40 dark:bg-amber-950/15'
                            }
                          >
                            <td className="px-3.5 py-2 font-medium text-[var(--color-text-secondary)]">
                              {formatLabel(key)}
                            </td>
                            {!isCreateOnly && (
                              <td className="px-3.5 py-2 font-mono text-[11px] break-all text-rose-700/90 dark:text-rose-400">
                                {oText !== null ? oText : <span className="text-[var(--color-text-muted)] font-sans">—</span>}
                              </td>
                            )}
                            {!isDeleteOnly && (
                              <td className="px-3.5 py-2 font-mono text-[11px] break-all text-emerald-700 dark:text-emerald-400">
                                {nText !== null ? nText : <span className="text-[var(--color-text-muted)] font-sans">—</span>}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">Old Value</span>
                    <pre className="p-3 rounded-lg bg-[var(--color-surface-2)]/70 border border-[var(--color-border)] overflow-x-auto max-h-64 text-[11px] font-mono text-[var(--color-text-primary)]">
                      {detail.oldValue ? JSON.stringify(detail.oldValue, null, 2) : 'null'}
                    </pre>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">New Value</span>
                    <pre className="p-3 rounded-lg bg-[var(--color-surface-2)]/70 border border-[var(--color-border)] overflow-x-auto max-h-64 text-[11px] font-mono text-[var(--color-text-primary)]">
                      {detail.newValue ? JSON.stringify(detail.newValue, null, 2) : 'null'}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
