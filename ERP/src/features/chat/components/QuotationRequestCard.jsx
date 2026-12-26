import React, { useState } from 'react';
import {
  FileText,
  User,
  Phone,
  Mail,
  DollarSign,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import Badge from '../../../components/common/Badge';

const formatINR = (val) => {
  if (val == null || isNaN(val)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(val);
};

export default function QuotationRequestCard({
  message,
  onUpdateStatus,
  isUpdating = false,
}) {
  const metadata = message.metadata || {};
  const status = message.actionStatus || 'OPEN';
  const [comment, setComment] = useState('');
  const [isActionOpen, setIsActionOpen] = useState(false);

  const getStatusBadge = () => {
    switch (status) {
      case 'COMPLETED':
        return (
          <Badge variant="success" dot size="sm">
            COMPLETED
          </Badge>
        );
      case 'IN_PROGRESS':
        return (
          <Badge variant="info" dot size="sm">
            IN PROGRESS
          </Badge>
        );
      case 'OPEN':
      default:
        return (
          <Badge variant="warning" dot size="sm">
            OPEN
          </Badge>
        );
    }
  };

  const handleStatusChange = (newStatus) => {
    if (onUpdateStatus) {
      onUpdateStatus(message.id, newStatus, comment);
      setIsActionOpen(false);
      setComment('');
    }
  };

  const cleanContent = (message.content || '')
    .replace(/\(\s*,\s*/g, '(')
    .replace(/\s*,\s*\)/g, ')')
    .replace(/\(\s*\)/g, '')
    .trim();

  const hasDetails = Boolean(
    metadata.clientName ||
    metadata.clientPhone ||
    metadata.clientEmail ||
    metadata.estimatedAmount != null ||
    metadata.amount != null
  );

  return (
    <div className="rounded-xl border border-[var(--color-border)] border-l-4 border-l-amber-400 dark:border-[#2A2F3D] dark:border-l-amber-400/80 bg-[var(--color-surface)] dark:bg-[#161922] p-4 max-w-lg w-full shadow-2xs transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--color-border)]/70 dark:border-[#2A2F3D]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-500/20 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold tracking-tight text-[var(--color-text-primary)] dark:text-white uppercase">
              Quotation Request
            </h4>
            <span className="text-[10px] font-mono text-[var(--color-text-muted)] dark:text-zinc-400">
              {message.referenceId ? `Ref: ${String(message.referenceId).substring(0, 8)}` : 'New CRM RFQ'}
            </span>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Main Content Summary */}
      <div className="py-3 text-xs text-[var(--color-text-primary)] dark:text-zinc-200 leading-relaxed">
        {cleanContent}
      </div>

      {/* Structured Details Grid */}
      {hasDetails && (
        <div className="grid grid-cols-2 gap-2 text-[11px] bg-[var(--color-surface-2)]/60 dark:bg-zinc-900/40 rounded-lg p-2.5 border border-[var(--color-border)]/80 dark:border-zinc-800">
          {metadata.clientName && (
            <div className="col-span-2 flex items-center gap-1.5 text-[var(--color-text-primary)] dark:text-zinc-300 font-semibold">
              <User className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
              <span className="truncate">{metadata.clientName}</span>
            </div>
          )}
          {metadata.clientPhone && (
            <div className="flex items-center gap-1.5 text-[var(--color-text-secondary)] dark:text-zinc-400">
              <Phone className="w-3 h-3 text-[var(--color-text-muted)] shrink-0" />
              <span className="truncate font-mono">{metadata.clientPhone}</span>
            </div>
          )}
          {metadata.clientEmail && (
            <div className="flex items-center gap-1.5 text-[var(--color-text-secondary)] dark:text-zinc-400">
              <Mail className="w-3 h-3 text-[var(--color-text-muted)] shrink-0" />
              <span className="truncate">{metadata.clientEmail}</span>
            </div>
          )}
          {(metadata.estimatedAmount != null || metadata.amount != null) && (
            <div className="col-span-2 pt-1.5 flex items-center justify-between border-t border-[var(--color-border)]/70 dark:border-zinc-800/80">
              <span className="text-[var(--color-text-muted)] dark:text-zinc-400">Estimated Value</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-xs">
                {formatINR(metadata.estimatedAmount || metadata.amount)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Action Controls for Accounts / Sales */}
      {status !== 'COMPLETED' && (
        <div className="mt-3 pt-3 border-t border-[var(--color-border)]/70 dark:border-[#2A2F3D] flex flex-wrap items-center justify-end gap-2">
          {status === 'OPEN' && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleStatusChange('IN_PROGRESS')}
              className="btn-secondary h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Clock className="w-3 h-3" />}
              Accept &amp; Start
            </button>
          )}

          <button
            type="button"
            disabled={isUpdating}
            onClick={() => setIsActionOpen(!isActionOpen)}
            className="btn-primary h-7 px-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-3 h-3" />
            Mark Completed
          </button>
        </div>
      )}

      {/* Complete with Comment Dialog */}
      {isActionOpen && (
        <div className="mt-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add quote # or notes (e.g. Quote QT-2026-0042 sent)..."
            className="w-full text-xs px-2.5 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setIsActionOpen(false)}
              className="px-2 py-1 text-[10px] text-zinc-600 dark:text-zinc-400 hover:underline"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => handleStatusChange('COMPLETED')}
              className="px-2.5 py-1 text-[10px] font-medium rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
            >
              Confirm Complete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
