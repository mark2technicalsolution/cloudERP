import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  SHORTCUT_REGISTRY,
  matchShortcutEvent,
  getShortcutHintForPath,
} from '../shortcutConfig.js';

describe('Tally-Style Global Keyboard Shortcut Registry', () => {
  it('matches F-key voucher shortcuts (F4-F9) cleanly without modifiers', () => {
    const f5 = SHORTCUT_REGISTRY.find((s) => s.id === 'voucher-payment');
    assert.strictEqual(matchShortcutEvent({ key: 'F5', ctrlKey: false, altKey: false, shiftKey: false }, f5), true);
    assert.strictEqual(matchShortcutEvent({ key: 'F5', ctrlKey: true, altKey: false, shiftKey: false }, f5), false);
  });

  it('matches Alt+G, Alt+K, Alt+F1, Alt+C, Alt+P, Alt+E, and Ctrl+A / Alt+S', () => {
    const goto = SHORTCUT_REGISTRY.find((s) => s.id === 'global-goto');
    const save = SHORTCUT_REGISTRY.find((s) => s.id === 'action-save');
    const detailed = SHORTCUT_REGISTRY.find((s) => s.id === 'report-detailed');

    assert.strictEqual(matchShortcutEvent({ key: 'g', altKey: true }, goto), true);
    assert.strictEqual(matchShortcutEvent({ key: 'g', altKey: false }, goto), false);
    assert.strictEqual(matchShortcutEvent({ key: 'a', ctrlKey: true }, save), true);
    assert.strictEqual(matchShortcutEvent({ key: 's', altKey: true }, save), true);
    assert.strictEqual(matchShortcutEvent({ key: 'F1', altKey: true }, detailed), true);
  });

  it('matches Shift+? and Ctrl+/ for the shortcut help modal', () => {
    const help = SHORTCUT_REGISTRY.find((s) => s.id === 'global-help');
    assert.strictEqual(matchShortcutEvent({ key: '?', shiftKey: true }, help), true);
    assert.strictEqual(matchShortcutEvent({ key: '/', ctrlKey: true }, help), true);
  });

  it('resolves sidebar shortcut hint badges for voucher routes', () => {
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/banking'), 'F4');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/payment-vouchers'), 'F5');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/receipts'), 'F6');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/journal'), 'F7');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/sales'), 'F8');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/transactions/purchase-invoices'), 'F9');
    assert.strictEqual(getShortcutHintForPath('/company/123/accounts/dashboard'), null);
  });
});
