/**
 * Centralized Tally-Style Keyboard Shortcut Registry for CloudERP.
 * Route paths are relative to the active company base (/company/:companyId).
 */

export const SHORTCUT_CATEGORIES = {
  GLOBAL: 'Global Navigation',
  VOUCHERS: 'Accounting & Vouchers',
  MASTERS_REPORTS: 'Masters & Reports',
  FORM_ACTIONS: 'Form & Actions',
};

export const SHORTCUT_REGISTRY = [
  // ── Global Navigation (Gateway) ───────────────────────────────────────────
  {
    id: 'global-goto',
    category: SHORTCUT_CATEGORIES.GLOBAL,
    label: 'Quick Go-To / Command Search',
    keys: 'Alt+G',
    altKeys: 'Ctrl+K',
    key: 'g',
    alt: true,
    action: 'OPEN_GOTO',
    allowInInput: true,
    preventDefault: true,
    description: 'Open quick Go-To navigation & account search bar',
  },
  {
    id: 'global-switch-company',
    category: SHORTCUT_CATEGORIES.GLOBAL,
    label: 'Switch Company / Organization',
    keys: 'Alt+K',
    key: 'k',
    alt: true,
    action: 'SWITCH_COMPANY',
    allowInInput: true,
    preventDefault: true,
    description: 'Toggle active company / tenant switcher',
  },
  {
    id: 'global-toggle-sidebar',
    category: SHORTCUT_CATEGORIES.GLOBAL,
    label: 'Toggle Navigation Sidebar',
    keys: 'Ctrl+B',
    key: 'b',
    ctrlOrMeta: true,
    displayOnly: true,
    description: 'Collapse or expand the left navigation sidebar',
  },
  {
    id: 'global-help',
    category: SHORTCUT_CATEGORIES.GLOBAL,
    label: 'Keyboard Shortcuts Cheat Sheet',
    keys: 'Shift+?',
    altKeys: 'Ctrl+/',
    key: '?',
    shift: true,
    altMatch: { key: '/', ctrlOrMeta: true },
    action: 'OPEN_HELP',
    allowInInput: false,
    preventDefault: true,
    description: 'Open this keyboard shortcuts reference modal',
  },

  // ── Accounting & Voucher Shortcuts ────────────────────────────────────────
  {
    id: 'voucher-contra',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Contra / Bank Transactions',
    badge: 'F4',
    keys: 'F4',
    key: 'f4',
    route: '/accounts/transactions/banking',
    permission: 'BANK_TRANSACTIONS',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to Bank / Contra transactions',
  },
  {
    id: 'voucher-payment',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Payment Voucher',
    badge: 'F5',
    keys: 'F5',
    key: 'f5',
    route: '/accounts/transactions/payment-vouchers',
    permission: 'PAYMENT_VOUCHERS',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to Payment Vouchers',
  },
  {
    id: 'voucher-receipt',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Receipt Voucher',
    badge: 'F6',
    keys: 'F6',
    key: 'f6',
    route: '/accounts/transactions/receipts',
    permission: 'RECEIPTS',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to Receipt Vouchers',
  },
  {
    id: 'voucher-journal',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Journal Voucher',
    badge: 'F7',
    keys: 'F7',
    key: 'f7',
    route: '/accounts/transactions/journal',
    permission: 'GL_JOURNALS',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to GL Journal Vouchers',
  },
  {
    id: 'voucher-sales',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Sales Invoice / Voucher',
    badge: 'F8',
    keys: 'F8',
    key: 'f8',
    route: '/accounts/transactions/sales',
    permission: 'SALES_INVOICES',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to Sales Invoices',
  },
  {
    id: 'voucher-purchase',
    category: SHORTCUT_CATEGORIES.VOUCHERS,
    label: 'Purchase Bill / Voucher',
    badge: 'F9',
    keys: 'F9',
    key: 'f9',
    route: '/accounts/transactions/purchase-invoices',
    permission: 'PURCHASE_INVOICES',
    allowInInput: false,
    preventDefault: true,
    description: 'Navigate to Purchase Invoices / Bills',
  },

  // ── Masters & Reports ─────────────────────────────────────────────────────
  {
    id: 'master-quick-create',
    category: SHORTCUT_CATEGORIES.MASTERS_REPORTS,
    label: 'Quick Create Master (Ledger / Item)',
    keys: 'Alt+C',
    key: 'c',
    alt: true,
    action: 'QUICK_CREATE_MASTER',
    route: '/accounts/masters/ledgers',
    permission: 'CHART_OF_ACCOUNTS',
    allowInInput: true,
    preventDefault: true,
    description: 'Create a master in active form or open Chart of Accounts',
  },
  {
    id: 'report-detailed',
    category: SHORTCUT_CATEGORIES.MASTERS_REPORTS,
    label: 'Toggle Detailed / Condensed Report',
    keys: 'Alt+F1',
    key: 'f1',
    alt: true,
    action: 'TOGGLE_REPORT_DETAIL',
    route: '/accounts/reports/trial-balance',
    permission: 'REPORTS',
    allowInInput: true,
    preventDefault: true,
    description: 'Toggle detailed report view or open Trial Balance',
  },

  // ── Form & Action Shortcuts ───────────────────────────────────────────────
  {
    id: 'action-save',
    category: SHORTCUT_CATEGORIES.FORM_ACTIONS,
    label: 'Save / Submit Active Form',
    keys: 'Ctrl+A',
    altKeys: 'Alt+S',
    key: 'a',
    ctrlOrMeta: true,
    altMatch: { key: 's', alt: true },
    action: 'SAVE_ACTIVE_FORM',
    allowInInput: true,
    requireActiveHandlerInInput: true,
    preventDefault: true,
    description: 'Submit the topmost active modal or voucher form',
  },
  {
    id: 'action-exit',
    category: SHORTCUT_CATEGORIES.FORM_ACTIONS,
    label: 'Close Modal / Go Back',
    keys: 'Esc',
    key: 'escape',
    action: 'EXIT_OR_CLOSE',
    allowInInput: true,
    preventDefault: false,
    description: 'Close the topmost open modal or navigate back',
  },
  {
    id: 'action-print',
    category: SHORTCUT_CATEGORIES.FORM_ACTIONS,
    label: 'Print / Export PDF',
    keys: 'Alt+P',
    key: 'p',
    alt: true,
    action: 'PRINT_CURRENT',
    allowInInput: true,
    preventDefault: true,
    description: 'Print or export current voucher or report as PDF',
  },
  {
    id: 'action-export',
    category: SHORTCUT_CATEGORIES.FORM_ACTIONS,
    label: 'Export Table / Report (Excel/CSV)',
    keys: 'Alt+E',
    key: 'e',
    alt: true,
    action: 'EXPORT_CURRENT',
    allowInInput: true,
    preventDefault: true,
    description: 'Export current report or data table',
  },
];

export function matchSingleCombo(event, combo) {
  if (!event || !combo || !combo.key) return false;
  const eventKey = String(event.key || '').toLowerCase();
  const targetKey = String(combo.key).toLowerCase();

  if (eventKey !== targetKey) return false;

  const needCtrl = Boolean(combo.ctrlOrMeta);
  const needAlt = Boolean(combo.alt);
  const needShift = Boolean(combo.shift);

  const hasCtrl = Boolean(event.ctrlKey || event.metaKey);
  const hasAlt = Boolean(event.altKey);
  const hasShift = Boolean(event.shiftKey);

  if (needCtrl !== hasCtrl) return false;
  if (needAlt !== hasAlt) return false;
  // For '?' Shift is naturally pressed on US keyboards, so only require Shift when specified
  if (needShift && !hasShift) return false;
  if (!needShift && targetKey !== '?' && hasShift && !needCtrl && !needAlt) return false;

  return true;
}

export function matchShortcutEvent(event, shortcut) {
  if (matchSingleCombo(event, shortcut)) return true;
  if (shortcut.altMatch && matchSingleCombo(event, shortcut.altMatch)) return true;
  return false;
}

export function getShortcutHintForPath(path) {
  if (!path || typeof path !== 'string') return null;
  const normalized = path.toLowerCase();
  const match = SHORTCUT_REGISTRY.find(
    (item) => item.badge && item.route && (normalized.endsWith(item.route) || normalized.includes(item.route))
  );
  return match ? match.badge : null;
}
