import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { build } from 'vite';

test('shop keyboard, invoice retry, scoped navigation and theme checks', async t => {
  const bundles = await build({
    configFile: false, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'src/tests/shopFixture.jsx', formats: ['iife'], name: 'ShopFixture' }
    }
  });
  const bundle = Array.isArray(bundles) ? bundles[0] : bundles;
  if (!('output' in bundle)) throw Error('Expected a completed Vite build');
  const css = bundle.output.find(file => file.type === 'asset' && file.fileName.endsWith('.css'));
  const script = bundle.output.find(file => file.type === 'chunk');
  if (css?.type !== 'asset' || typeof css.source !== 'string' || !script) throw Error('Missing fixture assets');
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => route.request().isNavigationRequest()
    ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="root"></div>' })
    : route.abort());
  await page.goto('https://shop.invalid/');
  await page.addStyleTag({ content: css.source });
  await page.addScriptTag({ content: script.code });
  assert.deepEqual(errors, []);
  const focused = selector => page.waitForSelector(selector + ':focus');
  assert.ok(await page.locator('#company-sidebar').evaluate(el => el instanceof HTMLElement && el.inert));
  await page.click('#start');
  await page.getByRole('dialog', { name: 'Invoice', exact: true }).waitFor();
  await focused('[aria-label="Close modal"]');
  await page.keyboard.press('Shift+Tab');
  await focused('#review');
  await page.keyboard.press('Tab');
  await focused('[aria-label="Close modal"]');
  await page.click('#review');
  await page.getByRole('dialog', { name: 'Confirm invoice' }).waitFor();
  await page.keyboard.press('Escape');
  await focused('#review');
  await page.click('#print');
  await page.getByText('1 PDF unavailable').waitFor();
  await page.click('#print');
  await page.getByText('1 INV-1').waitFor();
  assert.equal(await page.locator('output').innerText(), '₹12,34,567.50');
  for (const dark of [false, true]) {
    const metrics = await page.evaluate(async dark => {
      document.documentElement.classList.toggle('dark', dark);
      await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
      const luminance = rgb => rgb.match(/\d+/g).slice(0, 3).reduce((sum, n, i) => {
        const c = Number(n) / 255;
        return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      }, 0);
      return ['label', 'input', 'output'].map(selector => {
        const el = document.querySelector('.transaction-view ' + selector);
        const style = getComputedStyle(el);
        const fg = luminance(style.color);
        const bg = luminance(getComputedStyle(selector === 'input' ? el : el.parentElement).backgroundColor);
        return { selector, font: parseFloat(style.fontSize), ratio: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) };
      });
    }, dark);
    t.diagnostic(JSON.stringify({ dark, metrics }));
    for (const item of metrics) assert.ok(item.font >= 12 && item.ratio >= 4.5);
    for (const selector of ['#street', '#print', '[aria-label="Close modal"]']) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
    }
  }
  await page.keyboard.press('Escape');
  await focused('#start');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#menu');
  await focused('[aria-label="Close sidebar"]');
  const group = page.getByRole('button', { name: 'Shop' });
  assert.equal(await group.getAttribute('aria-expanded'), 'false');
  await page.keyboard.press('Shift+Tab');
  await focused('#company-mobile-sidebar [aria-expanded]');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Stock' }).waitFor();
  assert.equal(await group.getAttribute('aria-expanded'), 'true');
  await page.keyboard.press('Escape');
  await focused('#menu');
  assert.deepEqual(errors, []);
});
