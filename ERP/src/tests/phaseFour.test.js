import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { formatCurrency, formatAmount } from '../utils/formatters.js';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('F25 shared dialogs bind accessible names and use the keyboard scope', () => {
  for (const component of ['Modal', 'Drawer', 'ConfirmModal', 'ExportModal', 'UpdateModal', 'ShortcutHelpModal']) {
    const code = source(`components/common/${component}.jsx`);
    assert.match(code, /useDialogFocus\(/);
    assert.match(code, /aria-label(ledby)?=/);
    assert.ok(code.includes('{...panelProps}'));
  }
});

test('F28 invoice and stock amounts use the shared currency and quantity formats', () => {
  assert.equal(formatCurrency(1234567.5), '₹12,34,567.50');
  assert.equal(formatCurrency(1234567.5, 'USD'), '$1,234,567.50');
  assert.equal(formatAmount(1234567.125, 0, 3), '12,34,567.125');
  for (const path of ['inventory/pages/StockTracking', 'sales/pages/SalesInvoices',
    'sales/components/InvoiceFormModal', 'sales/components/InvoiceLineItemRow']) {
    assert.match(source(`features/${path}.jsx`), /formatCurrency\(/);
  }
});

test('F29 the audited permission and credit note files pass the configured lint rules', async () => {
  const results = await new ESLint().lintFiles([
    'src/api/account/creditNotes.js', 'src/utils/moduleNormalization.js', 'src/utils/moduleAccess.js'
  ]);
  assert.equal(results.length, 3);
  for (const file of results) assert.equal(file.errorCount, 0, file.filePath);
});

test('F29 discover both test conventions and run incremental JS checking', () => {
  const { scripts } = JSON.parse(source('../package.json'));
  for (const suffix of ['test', 'spec']) assert.ok(scripts.test.includes(`src/**/*.${suffix}.js`));
  const { compilerOptions } = JSON.parse(source('../jsconfig.check.json'));
  assert.equal(compilerOptions.checkJs, true);
  assert.equal(compilerOptions.strict, false);
});
