import { useDialogFocus } from '../hooks/useDialogFocus';
import React from "react";
import { X } from "lucide-react";

export default function CompanySidebarShell({
  desktopSidebarOpen,
  mobileSidebarOpen,
  closeMobile,
  sidebarContent,
}) {
  const { panelProps } = useDialogFocus(mobileSidebarOpen, closeMobile);
  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <aside
        id="company-sidebar"
        aria-label="Company navigation"
        ref={node => { if (node) node.inert = !desktopSidebarOpen; }}
        className={`hidden lg:flex flex-col bg-[var(--color-sidebar-bg)] border-r border-[var(--color-border)] fixed top-0 bottom-0 left-0 z-20 transition-transform duration-large ease-move overscroll-contain ${desktopSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ width: 'var(--sidebar-width)' }}
      >
        {sidebarContent}
      </aside>

      {/* ── Mobile Sidebar Overlay ── */}
      {mobileSidebarOpen && (
        <>
          <div aria-hidden="true"
            className="fixed inset-0 bg-zinc-900/40 backdrop-blur-xs z-[60] lg:hidden"
            onClick={() => closeMobile()}
          />
          <aside
            {...panelProps}
            id="company-mobile-sidebar"
            role="dialog"
            aria-modal="true"
            aria-label="Company navigation"
            className="fixed top-0 bottom-0 left-0 z-[70] flex flex-col bg-[var(--color-sidebar-bg)] border-r border-[var(--color-border)] animate-slide-in-right lg:hidden shadow-xl overscroll-contain max-w-[85vw]"
            style={{ width: 'var(--sidebar-width)' }}
          >
            <div className="absolute top-2.5 right-2.5 z-20">
              <button
                type="button"
                onClick={() => closeMobile()}
                className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors duration-micro ease-enter"
                aria-label="Close sidebar"
              >
                <X size={18} />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </>
      )}

    </>
  );
}
