import { useDialogFocus } from '../../hooks/useDialogFocus';
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, AlertTriangle, X, Loader2 } from 'lucide-react';

export default function ConfirmModal({ 
  open = undefined,
  isOpen = undefined,
  title, 
  message, 
  details = undefined,
  info = undefined,
  confirmLabel = 'Confirm', 
  confirmText = undefined,
  cancelLabel = 'Cancel', 
  cancelText = undefined,
  onConfirm, 
  onCancel = undefined,
  onClose = undefined,
  loading = false, 
  loadingText = undefined,
  isDestructive = undefined,
  type = undefined,
  variant = undefined,
  zIndex = 9999 
}) {
  const isModalOpen = Boolean(open ?? isOpen);
  const handleClose = onCancel || onClose;
  const finalConfirmLabel = confirmText || confirmLabel;
  const finalCancelLabel = cancelText || cancelLabel;
  const destructive = isDestructive !== undefined 
    ? isDestructive 
    : (type === 'danger' || variant === 'danger' || type === 'destructive' || variant === 'destructive' || true);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isModalOpen]);

  const { panelProps, titleId } = useDialogFocus(isModalOpen, loading ? null : handleClose);

  if (!isModalOpen) return null;

  const Icon = destructive ? Trash2 : AlertTriangle;

  // Clean up 'info' object if raw database record
  let displayInfo = info;
  if (info && typeof info === 'object') {
    displayInfo = {};
    const skipKeys = ['id', 'companyId', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt', 'isDeleted', 'version', '_class', 'active', 'status', 'company'];
    Object.entries(info).forEach(([key, value]) => {
      if (!skipKeys.includes(key) && value !== null && value !== '' && typeof value !== 'object') {
        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        displayInfo[formattedKey] = value;
      }
    });
    if (Object.keys(displayInfo).length === 0) displayInfo = null;
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !loading) {
      handleClose?.();
    }
  };

  return createPortal(
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 flex items-center justify-center bg-zinc-900/55 backdrop-blur-xs p-4 overflow-y-auto animate-fade-in"
      style={{ zIndex }}
      {...panelProps} role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={titleId + '-desc'}
    >
      <div 
        className="bg-[var(--color-surface)] w-[calc(100vw-32px)] sm:w-[430px] max-w-[460px] rounded-xl shadow-sm border border-[var(--color-border)] overflow-hidden my-auto flex flex-col shrink-0 animate-scale-in"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]/60 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${
              destructive 
                ? 'bg-rose-50 dark:bg-[#F0616D]/15 border border-rose-100 dark:border-[#F0616D]/30 text-rose-600 dark:text-[#F0616D]' 
                : 'bg-amber-50 dark:bg-[#F5B544]/15 border border-amber-100 dark:border-[#F5B544]/30 text-amber-600 dark:text-[#F5B544]'
            }`}>
              <Icon size={16} />
            </div>
            <h3 id={titleId} className="text-sm sm:text-base font-bold text-[#2E3D28] dark:text-[#E6E8EE] tracking-tight truncate">
              {title || (destructive ? 'Delete Confirmation' : 'Confirm Action')}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="p-1 text-zinc-400 hover:text-zinc-700 dark:text-[#6B7184] dark:hover:text-[#E6E8EE] hover:bg-zinc-200/60 dark:hover:bg-[#222736] rounded-lg transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
            aria-label="Close dialog"
            title="Close"
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="p-5 overflow-y-auto flex-1 bg-[var(--color-surface)]">
          <div id={titleId + '-desc'} className="text-[#2E3D28] dark:text-[#E6E8EE] text-xs sm:text-sm font-medium leading-relaxed">
            {message}
          </div>

          {details && (
            <p className="text-xs text-[#485942] dark:text-[#A0A6B5] mt-2 leading-relaxed">
              {details}
            </p>
          )}

          {/* Optional Record Details Info */}
          {displayInfo && typeof displayInfo === 'object' && Object.keys(displayInfo).length > 0 && (
            <div className="mt-4 bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-lg overflow-hidden text-left shadow-2xs max-h-[30vh] overflow-y-auto">
              <div className="erp-table-container">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-zinc-200/70 dark:divide-[#2A2F3D]">
                  {Object.entries(displayInfo).map(([key, value]) => (
                    <tr key={key} className="bg-white dark:bg-[#1D212C]">
                      <td className="px-3 py-2 text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5] font-semibold w-1/3 bg-zinc-50/80 dark:bg-[#161922]">{key}</td>
                      <td className="px-3 py-2 text-xs text-zinc-900 dark:text-[#E6E8EE] font-medium truncate">{String(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer Actions ── */}
        <div className="px-5 py-3.5 border-t border-[#D5D8CA] dark:border-[#2A2F3D] bg-[#EDEEE4]/40 dark:bg-[#161922] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="h-[36px] px-4 text-xs font-semibold text-[#485942] dark:text-[#E6E8EE] hover:text-[#2E3D28] bg-white dark:bg-[#1D212C] border border-[#D5D8CA] dark:border-[#2A2F3D] rounded-lg hover:bg-[#EDEEE4] dark:hover:bg-[#222736] transition-colors active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {finalCancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-[36px] px-4 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer ${
              destructive 
                ? 'bg-rose-600 hover:bg-rose-700 dark:bg-[#F0616D] dark:hover:bg-[#d94854]' 
                : 'bg-[#2E3D28] hover:bg-[#3C4E34] active:bg-[#243320] dark:bg-[#4C8DFF] text-white dark:hover:bg-[#6AA1FF]'
            }`}
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>{loadingText || (destructive ? 'Deleting...' : 'Processing...')}</span>
              </>
            ) : (
              <>
                <Icon size={14} />
                <span>{finalConfirmLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
