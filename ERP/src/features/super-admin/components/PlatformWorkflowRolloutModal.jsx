import React, { useState } from 'react';
import {
  X, Play, ShieldAlert, CheckCircle2, Building2, AlertTriangle,
  ArrowRight, Check, RefreshCw
} from 'lucide-react';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { platformWorkflowTemplatesApi } from '../../../api/account/workflowDefinitions';

export default function PlatformWorkflowRolloutModal({ isOpen, onClose, template, onSuccess }) {
  const dispatch = useAppDispatch();
  const [rolloutMode, setRolloutMode] = useState('NON_CUSTOMIZED');
  const [propagateToCompanies, setPropagateToCompanies] = useState(true);
  const [forceConfirmed, setForceConfirmed] = useState(false);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  if (!isOpen || !template) return null;

  const handleExecute = async () => {
    if (rolloutMode === 'FORCE_ALL' && !forceConfirmed) {
      dispatch(addAlert({ type: 'error', message: 'Please confirm force overwrite by ticking the checkbox' }));
      return;
    }

    setIsSubmitting(true);
    setResult(null);

    try {
      const response = await platformWorkflowTemplatesApi.rollout(template.id, {
        rolloutMode,
        propagateToCompanies,
        comment: comment.trim() || `Rollout executed for template ${template.templateCode} (v${template.version || 1})`
      });

      setResult(response);
      dispatch(addAlert({ type: 'success', message: 'Rollout executed successfully!' }));
      onSuccess?.();
    } catch (err) {
      dispatch(addAlert({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Rollout failed'
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 dark:bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-[var(--color-surface)] rounded-xl shadow-lg w-full max-w-lg overflow-hidden animate-scale-up border border-[var(--color-border)] flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 flex items-center justify-center bg-[var(--color-primary-light)] text-[var(--color-primary)] rounded-lg">
              <Play size={17} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[var(--color-text-primary)] leading-tight">
                Rollout Workflow Template
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 truncate">
                {template.templateName} ({template.templateCode}) • v{template.version || 1}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 shrink-0 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-2)] rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Result Alert if just finished */}
          {result && (
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
                <CheckCircle2 size={16} />
                <span>Rollout Completed Successfully</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                <div className="p-2 rounded-md bg-white/70 dark:bg-[#161922]/60 border border-emerald-100 dark:border-emerald-800/30">
                  <span className="block text-[11px] text-[var(--color-text-secondary)]">Organizations</span>
                  <span className="font-bold text-sm text-[var(--color-text-primary)]">
                    {result.affectedOrganizationsCount ?? 0}
                  </span>
                </div>
                <div className="p-2 rounded-md bg-white/70 dark:bg-[#161922]/60 border border-emerald-100 dark:border-emerald-800/30">
                  <span className="block text-[11px] text-[var(--color-text-secondary)]">Companies</span>
                  <span className="font-bold text-sm text-[var(--color-text-primary)]">
                    {result.affectedCompaniesCount ?? 0}
                  </span>
                </div>
                <div className="p-2 rounded-md bg-white/70 dark:bg-[#161922]/60 border border-emerald-100 dark:border-emerald-800/30">
                  <span className="block text-[11px] text-[var(--color-text-secondary)]">Status</span>
                  <span className="font-bold text-xs text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    {result.status || 'COMPLETED'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Rollout Mode Selection */}
          <div>
            <label className="block text-[11px] font-bold text-[var(--color-text-secondary)] mb-2 uppercase tracking-wider">
              Select Rollout Scope <span className="text-rose-500">*</span>
            </label>

            <div className="space-y-2">
              {/* Option 1: NON_CUSTOMIZED */}
              <div
                onClick={() => setRolloutMode('NON_CUSTOMIZED')}
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 p-3 rounded-lg border cursor-pointer transition-colors flex items-start gap-3 ${
                  rolloutMode === 'NON_CUSTOMIZED'
                    ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary-light)]/50 dark:bg-[var(--color-primary-light)]'
                    : 'border-[var(--color-border)] hover:bg-[var(--color-surface-2)]/60'
                }`}
                role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRolloutMode('NON_CUSTOMIZED'); } }}>
                <div className={`mt-0.5 w-7 h-7 shrink-0 flex items-center justify-center rounded-md ${
                  rolloutMode === 'NON_CUSTOMIZED'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)]'
                }`}>
                  <CheckCircle2 size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Non-Customized Organizations
                    </span>
                    <span className="text-[10px] bg-[var(--color-primary-light)] text-[var(--color-primary)] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                      Recommended
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 leading-relaxed">
                    Updates existing organizations using standard defaults. Safely preserves organizations with customized workflow modifications.
                  </p>
                </div>
              </div>

              {/* Option 2: NEW_ORGS_ONLY */}
              <div
                onClick={() => setRolloutMode('NEW_ORGS_ONLY')}
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 p-3 rounded-lg border cursor-pointer transition-colors flex items-start gap-3 ${
                  rolloutMode === 'NEW_ORGS_ONLY'
                    ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary-light)]/50 dark:bg-[var(--color-primary-light)]'
                    : 'border-[var(--color-border)] hover:bg-[var(--color-surface-2)]/60'
                }`}
                role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRolloutMode('NEW_ORGS_ONLY'); } }}>
                <div className={`mt-0.5 w-7 h-7 shrink-0 flex items-center justify-center rounded-md ${
                  rolloutMode === 'NEW_ORGS_ONLY'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)]'
                }`}>
                  <Building2 size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                    New Organizations Only
                  </span>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 leading-relaxed">
                    Only applies to future newly created organizations during signup. Zero disruption to existing organizations.
                  </p>
                </div>
              </div>

              {/* Option 3: FORCE_ALL */}
              <div
                onClick={() => setRolloutMode('FORCE_ALL')}
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 p-3 rounded-lg border cursor-pointer transition-colors flex items-start gap-3 ${
                  rolloutMode === 'FORCE_ALL'
                    ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/25'
                    : 'border-[var(--color-border)] hover:bg-[var(--color-surface-2)]/60'
                }`}
                role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRolloutMode('FORCE_ALL'); } }}>
                <div className={`mt-0.5 w-7 h-7 shrink-0 flex items-center justify-center rounded-md ${
                  rolloutMode === 'FORCE_ALL'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)]'
                }`}>
                  <ShieldAlert size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Force Overwrite All Organizations
                    </span>
                    <span className="text-[10px] bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                      Dangerous
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 leading-relaxed">
                    Forces replacement across ALL organizations and their companies, resetting custom stages or approver chains.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Propagate to Companies Toggle */}
          <div className="p-3 rounded-lg bg-[var(--color-surface-2)]/70 border border-[var(--color-border)]">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={propagateToCompanies}
                onChange={(e) => setPropagateToCompanies(e.target.checked)}
                className="mt-0.5 rounded border-[var(--color-border)] accent-[var(--color-primary)] focus:ring-[var(--color-primary)]/25 h-4 w-4 shrink-0"
              />
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[var(--color-text-primary)] block">
                  Propagate to company instances
                </span>
                <span className="text-xs text-[var(--color-text-secondary)] leading-relaxed block mt-0.5">
                  Automatically synchronizes company workflow definitions under eligible organizations.
                </span>
              </div>
            </label>
          </div>

          {/* Force confirmation banner */}
          {rolloutMode === 'FORCE_ALL' && (
            <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                  <strong>Warning:</strong> Force mode will replace custom approval stages and approver roles configured by organization administrators.
                </p>
              </div>
              <label className="flex items-start gap-2 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={forceConfirmed}
                  onChange={(e) => setForceConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-rose-400 accent-rose-600 focus:ring-rose-500 h-4 w-4 shrink-0"
                />
                <span className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                  I understand and wish to proceed with force overwrite
                </span>
              </label>
            </div>
          )}

          {/* Audit comment */}
          <div>
            <label className="block text-[11px] font-bold text-[var(--color-text-secondary)] mb-1.5 uppercase tracking-wider">
              Rollout Audit Note <span className="font-normal normal-case tracking-normal">(Optional)</span>
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              placeholder="e.g. Scheduled rollout of 2026 fiscal year policy updates..."
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]/70 text-xs leading-relaxed outline-none resize-none transition-colors focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--color-border)] flex justify-end gap-2.5 bg-[var(--color-surface)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary whitespace-nowrap"
          >
            {result ? 'Close' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleExecute}
            disabled={isSubmitting || (rolloutMode === 'FORCE_ALL' && !forceConfirmed)}
            className={`btn-primary inline-flex items-center gap-1.5 whitespace-nowrap ${
              rolloutMode === 'FORCE_ALL' ? 'bg-rose-600 hover:bg-rose-700 border-rose-600 focus:ring-rose-200' : ''
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Executing...</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>{rolloutMode === 'FORCE_ALL' ? 'Force Rollout' : 'Execute Rollout'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

