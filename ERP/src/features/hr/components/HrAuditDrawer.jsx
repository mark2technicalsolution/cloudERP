import React, { useMemo } from 'react';
import { X, History, User, Clock, ArrowRight } from 'lucide-react';
import { useGetHrmsAuditLogsQuery } from '../../../api/hr';
import { resolveAuditActor, resolveAuditTimestamp } from '../../../utils/auditDisplay';

function formatFieldDiff(oldVal, newVal) {
  if (!oldVal && !newVal) return [];
  const oldObj = typeof oldVal === 'object' && oldVal !== null ? oldVal : {};
  const newObj = typeof newVal === 'object' && newVal !== null ? newVal : {};
  const keys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));
  return keys
    .filter((k) => JSON.stringify(oldObj[k]) !== JSON.stringify(newObj[k]))
    .map((k) => ({
      field: k,
      from: oldObj[k] !== undefined && oldObj[k] !== null && oldObj[k] !== '' ? String(oldObj[k]) : '—',
      to: newObj[k] !== undefined && newObj[k] !== null && newObj[k] !== '' ? String(newObj[k]) : '—',
    }));
}

export default function HrAuditDrawer({ isOpen, onClose, row, entityName, entityLabel, companyId }) {
  const { data: logsRes, isLoading } = useGetHrmsAuditLogsQuery(
    {
      companyId,
      entityName: entityName || undefined,
      page: 1,
      size: 50,
    },
    { skip: !isOpen || !row?.id }
  );

  const entries = useMemo(() => {
    const raw = Array.isArray(logsRes)
      ? logsRes
      : Array.isArray(logsRes?.data)
        ? logsRes.data
        : [];
    return raw
      .filter((log) => !row?.id || String(log.entityId) === String(row.id))
      .sort((a, b) => new Date(b.performedAt || b.createdAt || 0) - new Date(a.performedAt || a.createdAt || 0));
  }, [logsRes, row?.id]);

  if (!isOpen || !row) return null;

  const createdBy = resolveAuditActor(row, 'created', 'System');
  const createdAt = resolveAuditTimestamp(row, 'created', '—');
  const updatedBy = resolveAuditActor(row, 'updated', 'System');
  const updatedAt = resolveAuditTimestamp(row, 'updated', '—');

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white dark:bg-[#161922] h-full shadow-xl border-l border-zinc-200 dark:border-[#2A2F3D] flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#2A2F3D] flex items-center justify-between bg-zinc-50 dark:bg-[#1D212C]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <History size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-[#E6E8EE] truncate">
                Audit History
              </h3>
              <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] truncate">
                {entityName || 'Record'}{entityLabel ? ` • ${entityLabel}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-[#E6E8EE] hover:bg-zinc-200/60 dark:hover:bg-[#2A2F3D] transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-3">
            <div className="p-3.5 rounded-lg border border-zinc-200/80 dark:border-[#2A2F3D] bg-zinc-50/70 dark:bg-[#1D212C]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1.5">
                Created
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                <User size={13} className="text-zinc-400 shrink-0" />
                <span className="truncate">{createdBy}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-[#A0A6B5] mt-1">
                <Clock size={12} className="text-zinc-400 shrink-0" />
                <span>{createdAt}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-zinc-200/80 dark:border-[#2A2F3D] bg-zinc-50/70 dark:bg-[#1D212C]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-[#4C8DFF] mb-1.5">
                Last Updated
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-[#E6E8EE]">
                <User size={13} className="text-zinc-400 shrink-0" />
                <span className="truncate">{updatedBy}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-[#A0A6B5] mt-1">
                <Clock size={12} className="text-zinc-400 shrink-0" />
                <span>{updatedAt}</span>
              </div>
            </div>
          </div>

          {/* Chronological Entries */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] mb-3">
              Change Timeline
            </h4>
            {isLoading ? (
              <p className="text-xs text-zinc-400 py-4 text-center">Loading audit timeline...</p>
            ) : entries.length === 0 ? (
              <div className="p-4 rounded-lg border border-dashed border-zinc-200 dark:border-[#2A2F3D] text-xs text-zinc-500 dark:text-[#A0A6B5] text-center">
                No detailed field-level audit events recorded for this record yet (—).
              </div>
            ) : (
              <div className="relative pl-4 border-l-2 border-zinc-200 dark:border-[#2A2F3D] space-y-4">
                {entries.map((entry, idx) => {
                  const diffs = formatFieldDiff(entry.oldValue, entry.newValue);
                  const actor = entry.performedByUsername || entry.actorName || 'System';
                  const ts = entry.performedAt || entry.createdAt;
                  return (
                    <div key={entry.id || idx} className="relative bg-zinc-50/70 dark:bg-[#1D212C] rounded-lg border border-zinc-200/80 dark:border-[#2A2F3D] p-3">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary">
                          {entry.actionType || 'EVENT'}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {ts ? new Date(ts).toLocaleString('en-IN') : '—'}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-zinc-800 dark:text-[#E6E8EE]">
                        By: {actor}
                      </p>
                      {diffs.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-zinc-200/70 dark:border-[#2A2F3D] space-y-1">
                          {diffs.map((d) => (
                            <div key={d.field} className="text-[11px] flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono text-zinc-500">{d.field}:</span>
                              <span className="text-zinc-500 line-through">{d.from}</span>
                              <ArrowRight size={10} className="text-zinc-400" />
                              <span className="font-semibold text-zinc-800 dark:text-[#E6E8EE]">{d.to}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
