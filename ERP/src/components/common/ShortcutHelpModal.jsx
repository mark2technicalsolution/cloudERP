import { useDialogFocus } from '../../hooks/useDialogFocus';
import React, { useMemo } from 'react';
import { Keyboard, X, Lock } from 'lucide-react';
import { SHORTCUT_CATEGORIES } from '../../config/shortcutConfig';
import { useKeyboardShortcuts } from '../../context/ShortcutContext';

export default function ShortcutHelpModal() {
  const { shortcuts, helpOpen, closeHelp, hasPermissionForShortcut } = useKeyboardShortcuts();

  const { panelProps } = useDialogFocus(helpOpen, closeHelp);

  const grouped = useMemo(() => {
    const order = [
      SHORTCUT_CATEGORIES.GLOBAL,
      SHORTCUT_CATEGORIES.VOUCHERS,
      SHORTCUT_CATEGORIES.MASTERS_REPORTS,
      SHORTCUT_CATEGORIES.FORM_ACTIONS,
    ];
    return order.map((category) => ({
      category,
      items: (shortcuts || []).filter((s) => s.category === category),
    })).filter((g) => g.items.length > 0);
  }, [shortcuts]);

  if (!helpOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs p-4"
      onClick={closeHelp}
      {...panelProps} role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#161922] border border-zinc-200 dark:border-[#2A2F3D] shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#161922]/95 border-b border-zinc-200 dark:border-[#2A2F3D]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-light)] dark:bg-[var(--color-primary-light)] text-[var(--color-primary)] dark:text-[var(--color-primary)] flex items-center justify-center border border-[var(--color-primary)]/40 dark:border-[var(--color-primary)]/40">
              <Keyboard size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-[#E6E8EE]">
                Keyboard Shortcuts
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#A0A6B5]">
                Navigate vouchers, masters, reports, and actions quickly from your keyboard
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeHelp}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-[#E6E8EE] hover:bg-zinc-100 dark:hover:bg-[#222736] transition-colors"
            aria-label="Close keyboard shortcuts modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {grouped.map(({ category, items }) => (
            <div
              key={category}
              className="rounded-xl border border-zinc-200/80 dark:border-[#2A2F3D] bg-zinc-50/50 dark:bg-[#1D212C]/50 p-4 space-y-3"
            >
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-[#A0A6B5]">
                {category}
              </h3>
              <div className="space-y-2">
                {items.map((item) => {
                  const allowed = hasPermissionForShortcut(item);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg ${
                        allowed ? 'bg-white dark:bg-[#161922]' : 'opacity-50 bg-zinc-100/70 dark:bg-[#161922]/40'
                      } border border-zinc-200/60 dark:border-[#2A2F3D]/80`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-[#E6E8EE]">
                          <span>{item.label}</span>
                          {!allowed && <Lock size={11} className="text-zinc-400 shrink-0" title="No module permission" />}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-[#A0A6B5] leading-snug mt-0.5">
                          {item.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <kbd className="px-2 py-0.5 text-xs font-mono font-semibold rounded bg-zinc-100 dark:bg-[#222736] text-zinc-700 dark:text-[#E6E8EE] border border-zinc-300 dark:border-[#3A4154] shadow-2xs">
                          {item.keys}
                        </kbd>
                        {item.altKeys && (
                          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-100 dark:bg-[#222736] text-zinc-500 dark:text-[#A0A6B5] border border-zinc-200 dark:border-[#3A4154]">
                            {item.altKeys}
                          </kbd>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
