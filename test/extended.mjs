import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { readGear, buildPage } from '../scripts/build-page.mjs';

// Synthetic equipment only. The release catalog and dist/ never change during this test.
const native = {
  id: 'fixture-native',
  name: '虚拟原生镜头',
  mount: 'Nikon Z',
  type: '定焦',
  stops: [28],
  f: 'f/2',
  aperture: 2,
  diameter: 63,
  length: 42,
  weight: 100,
  filter: 49,
  focus: '0.4',
};
const {
  lenses: [adapted],
  adapters: [thin, thick],
} = await readGear('examples');

test('Offline extension – generic lenses, interchangeable adapters, comparison and export', async (t) => {
  const html = await buildPage({ lenses: [native, adapted], adapters: [thin, thick] });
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
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    offline: true,
    reducedMotion: 'reduce',
  });
  page.on('pageerror', (err) => issues.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push(msg.text());
  });
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) issues.push(req.url());
  });
  await page.setContent(html);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 });

  const settle = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    );
  const card = (lens) => page.locator(`button.lens[data-lens-id="${lens.id}"]`);
  const adapterA = page.locator('select[data-adapter="a"]');
  const adapterB = page.locator('select[data-adapter="b"]');
  const panelText = async () => (await page.innerText('#panel')).replace(/[\s,]/g, '');
  const image = () => page.locator('#render').evaluate((canvas) => canvas.toDataURL());

  // More kits than lenses must not duplicate cards or add a ring to the native lens.
  assert.equal(await page.locator('button.lens').count(), 2);
  assert.equal(await adapterA.count(), 0);
  assert.match(await panelText(), /810g/);
  await card(adapted).click();
  await page.locator('[data-view="2"]').click();
  await page.locator('#measure').click();
  await settle();
  assert.equal(await adapterA.locator('option').count(), 2);
  assert.equal(await adapterA.inputValue(), thin.id);
  assert.match(await panelText(), /1010g/);
  assert.match(await page.textContent('#dimensions'), /67\s*mm/);
  const before = await image();

  await adapterA.selectOption(thick.id);
  await settle();
  assert.match(await panelText(), /1045g/);
  assert.match(await page.textContent('#dimensions'), /75\s*mm/);
  assert.ok(before !== (await image()), 'Changing the ring must also update the 3D view');
  await page.selectOption('#bodyPicker', 'z5ii');
  await settle();
  assert.equal(await adapterA.inputValue(), thick.id);
  assert.match(await panelText(), /1035g/);
  assert.match(await page.textContent('#dimensions'), /75\s*mm/);
  await page.selectOption('#bodyPicker', 'zf');
  await settle();
  await page.locator('#capture').click();
  const filename = await page.getAttribute('#save', 'download');
  assert.ok(filename.includes(adapted.id) && filename.includes(thick.id));
  assert.ok(!filename.includes(thin.id));
  assert.match(filename, /\.png$/);
  await page.locator('#photoBox [data-close]').click();

  await card(native).click();
  await settle();
  assert.equal(await adapterA.count(), 0);
  assert.match(await panelText(), /810g/);
  assert.match(await page.textContent('#dimensions'), /42\s*mm/);
  await page.locator('[data-mode="compare"]').click();
  await adapterB.selectOption(thin.id);
  await settle();
  assert.match(await panelText(), /810g/);
  assert.match(await panelText(), /1010g/);
  await page.locator('#swap').click();
  assert.equal(await adapterA.inputValue(), thin.id);
  assert.equal(await adapterB.count(), 0);
  // Pick the same lens on both sides. Prefer a different ring instead of swapping lenses.
  await page.selectOption('[data-select=b]', '1');
  await settle();
  assert.equal(await adapterA.inputValue(), thin.id);
  assert.equal(await adapterB.inputValue(), thick.id);
  assert.match(await panelText(), /67mm75mm/);
  await page.locator('[data-mode=studio]').click();
  await adapterA.selectOption(thick.id);
  await settle();
  assert.equal(await adapterA.inputValue(), thick.id);
  await page.selectOption('[data-select=lens]', '0');
  assert.equal(await adapterA.count(), 0);
});
