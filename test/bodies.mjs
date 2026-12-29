import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { readGear } from '../scripts/build-page.mjs';

test('Offline – switch bodies, operate the Z5II and compare the same 50 mm lens', async (t) => {
  const { lenses } = await readGear();
  const index = (id) => String(lenses.findIndex((lens) => lens.id === id));
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-webgl'],
  });
  const issues = [];
  t.after(async () => {
    await browser.close();
    assert.deepEqual(issues, []);
  });
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  page.on('pageerror', (err) => issues.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push(msg.text());
  });
  const weights = async () =>
    (
      await page
        .locator('#panel .row')
        .filter({ hasText: '组合重量' })
        .locator('strong')
        .allTextContents()
    ).map((value) => value.replace(/[\s,]/g, ''));
  const capture = async (filename) => {
    await page.click('#capture');
    assert.equal(await page.getAttribute('#save', 'download'), filename);
    await page.click('#photoBox [data-close]');
  };
  await page.goto(new URL('../dist/index.html', import.meta.url).href);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 });
  assert.equal(await page.inputValue('#bodyPicker'), 'zf');
  await page.click('[data-lens-id="24-120"]');
  await page.click('[data-stop="120"]');
  await page.selectOption('#bodyPicker', 'z5ii');
  assert.equal(await page.inputValue('#focal'), '120');
  await page.click('[data-lens-id="50"]');
  await page.click('#measure');
  assert.match(await page.textContent('#dimensions'), /134 mm/);
  assert.match(await page.textContent('#dimensions'), /86.5 mm/);
  await page.click('#measure');
  assert.equal(await page.locator('#focal').count(), 0);
  assert.deepEqual(await weights(), ['1115g']);
  const dial = page.locator('[data-dial=modeDial]');
  assert.equal(await dial.locator('option:checked').textContent(), 'A');
  await dial.selectOption({ label: 'M' });
  await page.click('#reset');
  await capture('Nikon-Z5II-50mm.png');

  await page.click('[data-mode=compare]');
  await page.click('#sameLens');
  assert.equal(await page.inputValue('[data-select=b]'), index('50'));
  assert.equal(await page.getAttribute('[data-view="1"]', 'aria-pressed'), 'true');
  assert.deepEqual(await weights(), ['1115g', '1125g']);
  await page.selectOption('[data-select=b]', index('35'));
  await page.selectOption('#panel [data-body=a]', 'zf');
  await page.selectOption('#panel [data-body=b]', 'z5ii');
  await page.selectOption('[data-select=b]', index('50'));
  assert.deepEqual(await weights(), ['1125g', '1115g']);
  await page.click('#swap');
  assert.deepEqual(await weights(), ['1115g', '1125g']);
  await capture('Nikon-Z5II-50mm-vs-Nikon-Zf-50mm.png');
  await page.click('[data-mode=fit]');
  assert.equal(await page.inputValue('#bodyPicker'), 'z5ii');
  assert.equal(await dial.locator('option:checked').textContent(), 'M');

  const link = new URL('../dist/index.html?body=z5ii&lens=50', import.meta.url);
  await page.goto(link.href);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 });
  assert.equal(await page.inputValue('#bodyPicker'), 'z5ii');
  assert.equal(await page.getAttribute('.lens.active', 'data-lens-id'), '50');
  await page.click('[data-mode=compare]');
  assert.deepEqual(await weights(), ['1115g', '1125g']);
});
