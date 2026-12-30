import { chromium } from 'playwright-core';
import { readGear } from '../scripts/build-page.mjs';
const { lenses } = await readGear();
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';

const pageURL = new URL('../dist/index.html', import.meta.url).href;
let browser;
before(async () => {
  const path = process.env.CHROME_PATH;
  browser = await chromium.launch({
    ...(path ? { executablePath: path } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-webgl'],
  });
});
after(async () => {
  await browser?.close();
});

async function openPage(t, width, height, mobile = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    offline: true,
  });
  const issues = [];
  page.on('pageerror', (err) => issues.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push(msg.text());
  });
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) issues.push(req.url());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(issues, []);
  });
  await page.goto(pageURL);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 });
  assert.equal(await page.locator('.lens').count(), lenses.filter((l) => !l.recommendation).length);
  assert.equal(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth), true);
  assert.equal(
    await page.evaluate(() => document.querySelector('#render').toDataURL().length > 30000),
    true
  );
  return page;
}
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  );
async function click(page, selector) {
  await page.locator(selector).click();
  await settle(page);
}
test('Offline desktop – lenses, measurements, top dials, compare', async (t) => {
  const page = await openPage(t, 1280, 800);
  await click(page, '[data-lens-id="24-120"]');
  await click(page, '#measure');
  await click(page, '[data-stop="120"]');
  assert.equal(await page.textContent('#focalValue'), '120 mm');
  assert.match(await page.textContent('#dimensions'), /173 mm/);
  await click(page, '#measure');
  await click(page, '#toDials');
  const box = await page.locator('#render').boundingBox();
  await page.mouse.click(box.x + box.width * 0.63, box.y + box.height * 0.57);
  assert.equal(await page.inputValue('[data-dial="shutterDial"]'), '5');
  assert.match(await page.textContent('#toast'), /1\/250/);
  await click(page, '#reset');
  await click(page, '[data-lens-id="35"]');
  assert.equal(await page.locator('#focal').count(), 0);
  await click(page, '[data-lens-id="180-600"]');
  await click(page, '[data-stop="600"]');
  assert.equal(await page.textContent('#focalValue'), '600 mm');
  await click(page, '[data-mode="compare"]');
  const knob = await page.locator('#divider button').boundingBox();
  await page.mouse.move(knob.x + 20, knob.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.width * 0.74, knob.y + 20);
  await page.mouse.up();
  assert.ok(
    Math.abs((await page.locator('#divider').evaluate((el) => parseFloat(el.style.left))) - 74) < 1
  );
  await click(page, '#outline');
  assert.equal(await page.getAttribute('#outline', 'aria-pressed'), 'true');
  await click(page, '#swap');
  assert.equal(
    await page.inputValue('[data-select=b]'),
    String(lenses.findIndex((l) => l.id === '180-600'))
  );
});
test('Offline touch layout – studio, highlights, real PNG download', async (t) => {
  const page = await openPage(t, 390, 844, true);
  await click(page, '[data-lens-id="24-120"]');
  const canvas = page.locator('#render');
  const box = await canvas.boundingBox();
  await page.locator('[data-mode=studio]').tap();
  await page.locator('[data-scene="1"]').tap();
  await page.locator('#pick').tap();
  await page.touchscreen.tap(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await settle(page);
  assert.equal(await page.getAttribute('#pick', 'aria-pressed'), 'false');
  assert.notEqual(await page.inputValue('#azimuth'), '-45');
  await page.locator('#capture').tap();
  await page.locator('#photo').evaluate((img) => img.decode());
  const [w, h] = await page.locator('#photo').evaluate((el) => [el.naturalWidth, el.naturalHeight]);
  assert.equal(Math.max(w, h), 2048);
  assert.ok(Math.abs(w / h - box.width / box.height) < 0.002);
  const pending = page.waitForEvent('download');
  await page.locator('#save').tap();
  const saved = await pending;
  assert.equal(await saved.failure(), null);
  assert.match(saved.suggestedFilename(), /\.png$/);
  const bytes = [];
  for await (const chunk of await saved.createReadStream()) bytes.push(chunk);
  const png = Buffer.concat(bytes);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.ok(png.length > 80000);
});

test('Manual lens gallery – compare fixed-scale profiles and return to original kit', async (t) => {
  const page = await openPage(t, 390, 844, true);
  await click(page, '[data-lens-id="35"]');
  await click(page, '[data-shelf=manual]');
  const manual = lenses.filter((l) => l.recommendation && l.shelf !== 'm');
  assert.equal(await page.locator('.lens').count(), manual.length);
  await click(page, '#lineup');
  assert.equal(await page.locator('#lineupList img').count(), manual.length);
  const images = () => page.locator('#lineupList img').evaluateAll((els) => els.map((e) => e.src.length));
  const first = await images();
  assert.ok(first.every((n) => n > 30000));
  await click(page, '[data-angle="2"]');
  assert.notDeepEqual(await images(), first);
  await click(page, '#lineupList [aria-label*="SKOPAR"]');
  assert.equal(await page.locator('#lineupBox').isVisible(), false);
  assert.equal(await page.inputValue('[data-adapter=a]'), 'vm-z');
  assert.equal(await page.getAttribute('[data-view="2"]', 'aria-pressed'), 'true');
  assert.match(await page.innerText('#panel'), /921 g/);
  await click(page, '#measure');
  assert.match(await page.textContent('#dimensions'), /35\.3 mm/);
  await click(page, '[data-shelf=own]');
  assert.equal(await page.getAttribute('.lens.active', 'data-lens-id'), '35');
  await click(page, '[data-shelf=manual]');
  assert.equal(await page.getAttribute('.lens.active', 'data-lens-id'), 'skopar-28');
  await click(page, '[data-lens-id="septon-40"]');
  assert.equal(await page.locator('[data-adapter=a]').count(), 0);
  assert.match(await page.innerText('#panel'), /915 g/);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(pageURL + '?body=z5ii&lens=septon-40&lineup=1');
  await page.locator('#lineupBox').waitFor({ state: 'visible' });
  assert.ok(
    await page
      .locator('[data-angle]')
      .evaluateAll((buttons) =>
        buttons.every((b) => b.clientWidth >= 56 && b.scrollWidth <= b.clientWidth)
      )
  );
  assert.ok(await page.locator('#lineupBox').evaluate((box) => box.scrollHeight <= box.clientHeight + 1));
  assert.equal(await page.getAttribute('#lineupBodies [aria-pressed=true]', 'data-camera'), 'z5ii');
  assert.match(await page.innerText('#lineupList'), /905 g/);
});

test('M gallery – both cameras are visible, ring changes are previewed and applied on selection', async (t) => {
  const page = await openPage(t, 390, 844, true);
  const camera = (id) => '[data-camera="' + id + '"]';
  const activeBody = async (id) => {
    assert.equal(await page.inputValue('#bodyPicker'), id);
    assert.equal(await page.getAttribute('#panel ' + camera(id), 'aria-pressed'), 'true');
    assert.equal(await page.getAttribute('#lineupBodies ' + camera(id), 'aria-pressed'), 'true');
  };
  const checkFrames = async () =>
    page.locator('#lineupList img').evaluateAll((els) => els.map((e) => e.src.length));
  const ring = () => page.inputValue('[data-adapter=a]');
  await click(page, '#panel ' + camera('z5ii'));
  await click(page, '[data-shelf=m]');
  assert.equal(await page.locator('.lens').count(), 6);
  assert.equal(await ring(), 'shoten-black');
  await click(page, '#lineup');
  await activeBody('z5ii');
  assert.equal(await page.locator('.combo').count(), 6);
  assert.match(await page.innerText('#lineupList'), /1062 g/);
  const matched = await checkFrames();
  assert.equal(new Set(matched).size, 6);
  await page.selectOption('#lineupRing', 'black');
  const dark = await checkFrames();
  assert.deepEqual(matched.slice(0, 3), dark.slice(0, 3));
  assert.ok(dark.slice(3).every((len, i) => len !== matched[i + 3]));
  await click(page, '[data-angle="3"]');
  const top = await checkFrames();
  await click(page, '#lineupBodies ' + camera('zf'));
  await activeBody('zf');
  assert.equal(await page.inputValue('#lineupRing'), 'black');
  assert.equal(await page.getAttribute('[data-angle="3"]', 'aria-pressed'), 'true');
  assert.match(await page.innerText('#lineupList'), /1072 g/);
  assert.ok((await checkFrames()).every((len, i) => len !== top[i]));
  await click(page, '.combo[aria-label*="SUMMILUX"][aria-label*="银色"]');
  assert.equal(await ring(), 'shoten-black');
  assert.match(await page.innerText('#panel'), /59\.3 mm/);
  assert.match(await page.innerText('#panel'), /≈ 64\.6 mm/);
  await click(page, '#panel ' + camera('z5ii'));
  assert.equal(await ring(), 'shoten-black');
  assert.match(await page.innerText('#panel'), /1187 g/);
  await click(page, '[data-shelf=manual]');
  await click(page, '[data-shelf=own]');
  await click(page, '[data-shelf=m]');
  assert.equal(await page.getAttribute('.lens.active', 'data-lens-id'), 'leica-50-silver');
  assert.equal(await ring(), 'shoten-black');
  await click(page, '#lineup');
  await page.selectOption('#lineupRing', 'match');
  await click(page, '.combo[aria-label*="SUMMILUX"][aria-label*="银色"]');
  assert.equal(await ring(), 'shoten-silver');
  await page.goto(pageURL + '?body=z5ii&lens=leica-35-silver&adapter=shoten-black&lineup=1');
  await page.locator('#lineupBox[open]').waitFor();
  await activeBody('z5ii');
  await click(page, '.combo[aria-label*="SUMMICRON"][aria-label*="银色"]');
  assert.equal(await ring(), 'shoten-black');
  await click(page, '[data-mode=compare]');
  assert.equal(await page.inputValue('[data-body=a]'), 'z5ii');
  assert.equal(await page.inputValue('[data-body=b]'), 'zf');
  assert.equal(await page.inputValue('[data-adapter=b]'), 'shoten-black');
  await page.selectOption('[data-adapter=b]', 'shoten-silver');
  assert.equal(await ring(), 'shoten-black');
  assert.equal(await page.inputValue('[data-adapter=b]'), 'shoten-silver');
});

test('NIKKOR primes – marks persist across body changes and reload, and transfer via backup', async (t) => {
  const page = await openPage(t, 1440, 900);
  const quick = (kind) => '#markLens [data-mark=' + kind + ']';
  const saved = (id, kind) => '#savedLenses [data-item="' + id + '"][data-mark=' + kind + ']';
  const tab = (kind) => '.collectionTabs [data-filter=' + kind + ']';
  const count = async (kind, n) => assert.equal(await page.textContent(tab(kind) + ' b'), String(n));
  await click(page, '#favorites');
  await count('owned', 0);
  await count('wanted', 0);
  await count('all', lenses.length);
  await click(page, '#favoritesBox [data-close]');
  await click(page, quick('owned'));
  await click(page, '[data-lens-id="85"]');
  await click(page, quick('wanted'));
  assert.equal(await page.getAttribute('.lens.active', 'data-saved'), 'wanted');
  assert.equal(await page.innerText('#favoritesCount'), '2');
  await click(page, '#panel [data-camera=z5ii]');
  assert.equal(await page.getAttribute(quick('wanted'), 'aria-pressed'), 'true');
  assert.match(await page.innerText('#panel'), /1170 g/);
  await page.goto(pageURL + '?body=z5ii&lens=85&lineup=1');
  await page.locator('#lineupBox[open]').waitFor();
  assert.equal(await page.locator('.combo').count(), 6);
  assert.match(await page.innerText('#lineupList'), /1170 g/);
  await click(page, '.combo[aria-label*="85mm"]');
  assert.equal(await page.getAttribute(quick('wanted'), 'aria-pressed'), 'true');
  await click(page, '#favorites');
  await count('wanted', 1);
  await count('owned', 1);
  await click(page, tab('wanted'));
  const download = page.waitForEvent('download');
  await click(page, '#exportCollection');
  const file = await download;
  const chunks = [];
  for await (const part of await file.createReadStream()) chunks.push(part);
  const buffer = Buffer.concat(chunks);
  assert.deepEqual(JSON.parse(buffer).wanted, ['85']);
  await click(page, saved('85', 'owned'));
  await count('wanted', 0);
  await count('owned', 2);
  await click(page, '.emptySaved button');
  await click(page, saved('85', 'owned'));
  await count('owned', 1);
  await page.setInputFiles('#collectionFile', {
    name: 'backup.json',
    mimeType: 'application/json',
    buffer,
  });
  await page.getByText('已合并 2 支镜头').waitFor();
  await count('wanted', 1);
  await click(page, tab('wanted'));
  await click(page, '[data-try="85"]');
  assert.equal(await page.isVisible('#favoritesBox'), false);
  assert.equal(await page.inputValue('#bodyPicker'), 'z5ii');
  assert.equal(await page.getAttribute(quick('wanted'), 'aria-pressed'), 'true');
  await click(page, quick('wanted'));
  await page.reload();
  await page.locator('#lineupBox[open]').waitFor();
  await click(page, '#lineupBox [data-close]');
  assert.equal(await page.getAttribute(quick('wanted'), 'aria-pressed'), 'false');
});

test('Mobile collection – M colors stay independent and adapter choice survives a trip to the list', async (t) => {
  const page = await openPage(t, 375, 812, true);
  await page.tap('[data-shelf=m]');
  await page.tap('[data-lens-id="leica-35-silver"]');
  await page.selectOption('[data-adapter=a]', 'shoten-black');
  await page.tap('#markLens [data-mark=wanted]');
  await page.tap('[data-lens-id="leica-35-black"]');
  assert.equal(await page.getAttribute('#markLens [data-mark=wanted]', 'aria-pressed'), 'false');
  await page.tap('#favorites');
  assert.equal(await page.locator('.savedItem').count(), 1);
  await page.tap('[data-try="leica-35-silver"]');
  assert.equal(await page.inputValue('[data-adapter=a]'), 'shoten-black');
  assert.equal(await page.getAttribute('.lens.active', 'data-saved'), 'wanted');
  await page.tap('#markLens [data-mark=owned]');
  assert.equal(await page.getAttribute('.lens.active', 'data-saved'), 'owned');
  await page.tap('#favorites');
  await page.tap('.collectionTabs [data-filter=all]');
  for (const width of [320, 375, 390, 560, 768]) {
    await page.setViewportSize({ width, height: 760 });
    assert.ok(
      await page
        .locator('#favoritesBox')
        .evaluate((box) =>
          [box, box.querySelector('#savedLenses')].every((el) => el.scrollWidth <= el.clientWidth + 1)
        ),
      'overflow at ' + width
    );
  }
});

test('Starter link on first visit – strip the fragment, persist marks, keep later edits', async (t) => {
  const page = await openPage(t, 1280, 800);
  const url = pageURL + '?body=zf&lens=85';
  await page.goto(url + '#owned=20,40-se');
  await page.locator('#loading').waitFor({ state: 'hidden' });
  assert.equal(page.url(), url);
  assert.equal(await page.textContent('#favoritesCount'), '2');
  assert.equal(await page.getAttribute('[data-lens-id="20"]', 'data-saved'), 'owned');
  assert.equal(await page.getAttribute('[data-lens-id="40-se"]', 'data-saved'), 'owned');
  assert.equal(await page.getAttribute('[data-lens-id="85"]', 'data-saved'), null);
  await click(page, '[data-lens-id="20"]');
  await click(page, '#markLens [data-mark=wanted]');
  await page.reload();
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.goto(url + '#owned=20,40-se');
  await page.waitForURL(url);
  assert.equal(await page.getAttribute('[data-lens-id="20"]', 'data-saved'), 'wanted');
});
