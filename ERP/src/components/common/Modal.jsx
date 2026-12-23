import { useDialogFocus } from '../../hooks/useDialogFocus';
import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useKeyboardShortcuts } from '../../context/ShortcutContext';

const Modal = ({ isOpen, onClose, onSave = undefined, title = undefined, children, maxWidth = 'max-w-2xl', bodyClassName = undefined }) => {
  const modalShortcuts = useMemo(() => {
    if (!isOpen) return {};
    const bindings = {};
    if (typeof onClose === 'function') {
      bindings.EXIT_OR_CLOSE = () => onClose();
    }
    if (typeof onSave === 'function') {
      bindings.SAVE_ACTIVE_FORM = () => onSave();
    }
    return bindings;
  }, [isOpen, onClose, onSave]);

  useKeyboardShortcuts(modalShortcuts, { priority: 10 });

  const { panelProps, titleId } = useDialogFocus(isOpen, onClose);
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-zinc-900/50 dark:bg-black/60 backdrop-blur-[2px]">
      <div
        {...panelProps} role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
        className={`bg-white dark:bg-[#1D212C] rounded-t-xl sm:rounded-xl shadow-lg w-full ${maxWidth} overflow-hidden flex flex-col h-[94dvh] sm:h-auto sm:max-h-[90vh] max-h-dvh border-t sm:border border-zinc-200 dark:border-[#2A2F3D] animate-slide-up-mobile sm:animate-none`}
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-zinc-100 dark:border-[#2A2F3D] shrink-0 bg-white dark:bg-[#1D212C]">
          <h2 id={titleId} className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-[#E6E8EE] truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-zinc-400 dark:text-[#6B7184] hover:text-zinc-600 dark:hover:text-[#E6E8EE] hover:bg-zinc-100 dark:hover:bg-[#222736] rounded-lg transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className={bodyClassName || "p-4 sm:p-6 overflow-y-auto overscroll-contain touch-scroll safe-pb bg-white dark:bg-[#1D212C]"}>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
