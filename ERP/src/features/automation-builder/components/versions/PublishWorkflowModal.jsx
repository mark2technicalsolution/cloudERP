import React, { useState, useEffect, useRef } from 'react';
import { Upload, X, Loader2, AlertCircle, Tag } from 'lucide-react';

/**
 * Nexmool-themed modal replacing native window.prompt for publishing workflows.
 */
export function PublishWorkflowModal({
  isOpen,
  onClose,
  onConfirm,
  publishing = false,
  workflowName = '',
  currentVersion = null,
  nodeCount = 0,
  edgeCount = 0,
  error = null,
}) {
  const [summary, setSummary] = useState('Production release');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setSummary('Production release');
    const timer = setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !publishing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, publishing, onClose]);

  if (!isOpen) return null;

  const nextVersion = currentVersion ? Number(currentVersion) + 1 : 1;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (publishing) return;
    const trimmed = summary.trim() || 'Published via Automation Builder';
    onConfirm(trimmed);
  };

  return (
    <div aria-hidden="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !publishing) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-workflow-modal-title"
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60">
              <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3
                id="publish-workflow-modal-title"
                className="text-sm font-bold text-slate-800 dark:text-slate-100"
              >
                Publish Workflow Version
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Save draft, validate DAG, and activate v{nextVersion}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={publishing}
            aria-label="Close publish dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Target Metadata Summary */}
          <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Workflow
              </p>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {workflowName || 'Untitled Workflow'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold font-mono bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-full">
                <Tag className="w-2.5 h-2.5" />
                v{nextVersion}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300 rounded-full">
                {nodeCount}N · {edgeCount}E
              </span>
            </div>
          </div>

          {/* Change Summary Field */}
          <div>
            <label
              htmlFor="publish-change-summary"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Change Summary
            </label>
            <input
              id="publish-change-summary"
              ref={inputRef}
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              disabled={publishing}
              placeholder="e.g., Production release"
              className="w-full px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none transition-colors disabled:opacity-60"
            />
            <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              Latest draft will be saved and DAG-validated before publishing.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={publishing}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {publishing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  Publish v{nextVersion}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PublishWorkflowModal;
