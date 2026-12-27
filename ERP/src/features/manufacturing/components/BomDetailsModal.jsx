import React, { useState } from 'react';
import { X, FileText, Layers, History, Check, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useGetBomItemsQuery, useGetBomRevisionsQuery } from '../../../api/inventory/manufacturing.api';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';

export default function BomDetailsModal({ isOpen, onClose, bom }) {
  const [activeTab, setActiveTab] = useState('items'); // 'items' | 'revisions'

  const { data: items = [], isLoading: isLoadingItems } = useGetBomItemsQuery(bom?.id, {
    skip: !isOpen || !bom?.id
  });

  const { data: revisions = [], isLoading: isLoadingRevisions } = useGetBomRevisionsQuery(bom?.id, {
    skip: !isOpen || !bom?.id
  });

  if (!isOpen || !bom) return null;

  const getStatusBadge = (status) => {
    switch ((status || '').toUpperCase()) {
      case 'ACTIVE':
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200/60';
      case 'PENDING_APPROVAL':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200/60';
      case 'DRAFT':
        return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200';
      case 'OBSOLETE':
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200/60';
      default:
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200/60';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-6 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary dark:text-blue-400 flex items-center justify-center">
              <FileText size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                  {bom.name || 'Bill of Materials'}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(bom.status)}`}>
                  {bom.status || 'DRAFT'}
                </span>
                {bom.isDefault && (
                  <span className="text-[10px] font-bold px-1.5 py-0.2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded border border-blue-200/60">
                    Default
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                {bom.bomNumber || bom.id} • Rev {bom.revision || 1}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Overview Stats */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 border-b border-zinc-100 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Product</span>
            <p className="font-semibold text-zinc-900 dark:text-white truncate" title={bom.productName || bom.product}>
              {bom.productName || bom.product || 'Standard Good'}
            </p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Type</span>
            <p className="font-semibold text-zinc-900 dark:text-white">{bom.bomType || bom.type || 'STANDARD'}</p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Effective From</span>
            <p className="font-semibold text-zinc-900 dark:text-white">
              {bom.effectiveFrom ? bom.effectiveFrom.slice(0, 10) : '-'}
            </p>
          </div>
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Effective To</span>
            <p className="font-semibold text-zinc-900 dark:text-white">
              {bom.effectiveTo ? bom.effectiveTo.slice(0, 10) : 'Ongoing'}
            </p>
          </div>
        </div>

        {/* Tab Header */}
        <div className="flex items-center border-b border-zinc-100 dark:border-zinc-800 px-6 bg-white dark:bg-zinc-900 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('items')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'items'
                ? 'border-primary text-primary dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            <Layers size={14} />
            <span>Material Items ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('revisions')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'revisions'
                ? 'border-primary text-primary dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            <History size={14} />
            <span>Revision History ({revisions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'audit'
                ? 'border-primary text-primary dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
            }`}
          >
            <History size={14} />
            <span>Audit Log</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'items' && (
            <div>
              {isLoadingItems ? (
                <div className="py-12 text-center text-xs text-zinc-400">Loading component line items...</div>
              ) : items.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/60 dark:border-zinc-800">
                  No component materials registered for this BOM.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left text-xs min-w-[550px]">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-700 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      <tr>
                        <th className="py-2.5 px-3">Seq</th>
                        <th className="py-2.5 px-3">Material Component</th>
                        <th className="py-2.5 px-3 text-right">Quantity</th>
                        <th className="py-2.5 px-3 text-right">Scrap %</th>
                        <th className="py-2.5 px-3 text-right">Wastage %</th>
                        <th className="py-2.5 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 font-medium">
                      {items.map((it, idx) => (
                        <tr key={it.id || idx} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                          <td className="py-3 px-3 font-mono text-zinc-400">{it.sequence || idx + 1}</td>
                          <td className="py-3 px-3 font-bold text-zinc-900 dark:text-white">
                            {it.productName || it.materialName || it.productId}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-zinc-800 dark:text-zinc-200">
                            {it.quantity} {it.uomName || ''}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-zinc-500">{it.scrapPercentage || 0}%</td>
                          <td className="py-3 px-3 text-right font-mono text-zinc-500">{it.wastagePercentage || 0}%</td>
                          <td className="py-3 px-3 text-zinc-400 text-xs">{it.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'revisions' && (
            <div>
              {isLoadingRevisions ? (
                <div className="py-12 text-center text-xs text-zinc-400">Loading revision history...</div>
              ) : revisions.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-400 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/60 dark:border-zinc-800">
                  Initial revision (Rev 1) active. No prior revisions recorded.
                </div>
              ) : (
                <div className="space-y-3">
                  {revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 flex items-start justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-xs text-primary dark:text-blue-400">
                            Revision {rev.revisionNumber || rev.revision || '1'}
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-400">
                            {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Effective'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-300">
                          {rev.changeReason || rev.notes || 'Engineering change order updates'}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60">
                        {rev.status || 'COMMITTED'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Created Record</p>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">Created By</p>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {resolveAuditActor(bom, 'created', 'System')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">Created At</p>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mt-0.5">
                    {resolveAuditTimestamp(bom, 'created', '—')}
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Last Updated</p>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">Updated By</p>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                    {resolveAuditActor(bom, 'updated', 'System')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold">Updated At</p>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 mt-0.5">
                    {resolveAuditTimestamp(bom, 'updated', '—')}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
