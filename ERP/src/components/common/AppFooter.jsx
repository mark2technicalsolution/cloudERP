import React from 'react';

/**
 * Shared Application Footer component.
 * Displays standard Nexmool branding and copyright notice.
 * Positioned cleanly with mt-auto for full-height flex layouts.
 *
 * @param {Object} props
 * @param {string} [props.className] - Optional custom CSS classes
 * @param {string} [props.id] - Optional HTML id
 */
export default function AppFooter({ className = '', id = 'app-footer' }) {
  return (
    <footer
      id={id}
      data-testid="app-footer"
      className={`w-full py-4 text-center text-xs font-medium text-zinc-400 dark:text-zinc-500 border-t border-zinc-200/60 dark:border-zinc-800/60 mt-auto shrink-0 bg-transparent ${className}`}
    >
      &copy; 2026 Nexmool &middot; Powered by{' '}
      <a
        href="https://nexmool.com"
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:underline transition-colors"
      >
        nexmool.com
      </a>
    </footer>
  );
}

