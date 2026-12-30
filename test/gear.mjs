import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from 'three';
import { readGear, buildPage } from '../scripts/build-page.mjs';
import { createInventory, apertureAt, makeKit } from '../src/gear/registry.js';
import { bodies } from '../src/gear/bodies.js';
import { createMount } from '../src/gear/mount.js';

const {
  lenses: [lens],
  adapters,
} = await readGear('examples');
const [thin, thick] = adapters;
const native = { ...lens, id: 'native', mount: 'Nikon Z' };
const foreign = { ...thin, id: 'foreign', bodyMount: 'Other' };

test('One record per lens, direct mount and compatible adapters only', () => {
  const { kits } = createInventory({ lenses: [lens, native], adapters: [foreign, thin, thick] });
  assert.deepEqual(
    kits.map((k) => [k.offset, k.length, k.weight]),
    [
      [12, 67, 1010],
      [20, 75, 1045],
      [0, 55, 960],
    ]
  );
  assert.equal(kits[2].adapter, null);
  assert.throws(() => makeKit(native, thin), /不匹配/);
  assert.throws(() => makeKit(lens, null), /不匹配/);
  assert.throws(() => makeKit(lens, foreign), /不匹配/);
  assert.throws(() => createInventory({ lenses: [lens], adapters: [foreign] }), /需要/);
  const onlyThick = createInventory({ lenses: [{ ...lens, adapterIds: [thick.id] }], adapters });
  assert.deepEqual(
    onlyThick.kits.map((k) => k.adapter.id),
    [thick.id]
  );
});

test('Reject malformed specs and references before publishing an offline file', async () => {
  for (const bad of [
    { stops: [55, 30] },
    { diameter: -1 },
    { length: 0 },
    { adapterIds: ['missing'] },
    { extension: 40 },
    { aperture: [[30, 2]] },
    { source: 'bad link' },
  ]) {
    assert.throws(() => createInventory({ lenses: [{ ...lens, ...bad }], adapters }), /demo-50/);
  }
  assert.throws(() => createInventory({ lenses: [native, native] }), /重复/);
  assert.throws(() => createInventory({ lenses: [native], adapters: [thin, thin] }), /重复/);
  await assert.rejects(buildPage({ lenses: [{ ...native, model: 'missingFactory' }] }), /未注册/);
});

test('Mount position, physical span, zoom travel and reusing the same ring are independent', () => {
  const zoom = {
    ...lens,
    id: 'zoom',
    stops: [30, 50, 80],
    aperture: [
      [30, 2],
      [50, 2.8],
      [80, 4],
    ],
    extension: 26,
  };
  const { kits } = createInventory({ lenses: [lens, zoom, native], adapters });
  const mount = createMount();
  assert.equal(mount.show(kits[0], 50), 67);
  const [glass, ring] = mount.visibleParts();
  assert.equal(glass.position.z, 12);
  assert.equal(new Box3().setFromObject(ring).max.z, 12);
  assert.equal(mount.show(kits[1], 50), 75);
  assert.equal(mount.visibleParts()[0], glass);
  assert.equal(ring.visible, false);
  assert.equal(mount.show(kits[2], 80), 93);
  assert.equal(mount.visibleParts()[1], ring);
  assert.equal(new Box3().setFromObject(mount.visibleParts()[0]).max.z, 93);
  assert.equal(mount.show(kits[3], 30), 75);
  assert.equal(mount.show(kits[4], 50), 55);
  assert.equal(mount.visibleParts().length, 1);
  assert.equal(mount.visibleParts()[0].position.z, 0);
  assert.deepEqual(
    [30, 49, 50, 80].map((mm) => apertureAt(zoom, mm)),
    [2, 2, 2.8, 4]
  );
  assert.equal(apertureAt(native, 50), 2);
});

test('The 50mm is a fixed-length native lens on both Nikon bodies', async () => {
  const fifty = createInventory(await readGear()).lenses.find((l) => l.id === '50');
  assert.deepEqual(fifty.stops, [50]);
  assert.equal(fifty.extension, 0);
  assert.equal(fifty.diameter, 76);
  for (const body of Object.values(bodies)) {
    const kit = makeKit(fifty, null, body);
    assert.equal(kit.weight, body.weight + 415);
    assert.equal(kit.bottom, body.bottom);
    assert.equal(kit.offset, 0);
    assert.equal(apertureAt(fifty, 50), 1.8);
    assert.equal(kit.length, 86.5);
  }
});

test('S and SE primes – native fit, body weights and fixed 3D dimensions', async () => {
  const { kits } = createInventory(await readGear());
  const mount = createMount();
  // Lens ID, focal length, f-number, diameter, length, lens weight, Z f total, Z5II total.
  const primes = [
    ['85', 85, 1.8, 75, 99, 470, 1180, 1170],
    ['20', 20, 1.8, 84.5, 108.5, 505, 1215, 1205],
    ['28-se', 28, 2.8, 71.5, 43, 160, 870, 860],
    ['40-se', 40, 2, 71.5, 45.5, 170, 880, 870],
  ];
  for (const [id, focal, aperture, diameter, length, weight, zf, z5ii] of primes) {
    const options = kits.filter((kit) => kit.lens.id === id);
    assert.equal(options.length, 1, id);
    const [kit] = options;
    const { lens } = kit;
    assert.equal(lens.mount, 'Nikon Z', id);
    assert.equal(lens.manual, false, id);
    assert.equal(kit.adapter, null, id);
    assert.equal(kit.offset, 0, id);
    assert.deepEqual(lens.stops, [focal], id);
    assert.equal(lens.extension, 0, id);
    assert.equal(apertureAt(lens, focal), aperture, id);
    assert.equal(lens.diameter, diameter, id);
    assert.equal(lens.weight, weight, id);
    for (const [body, total] of [
      [bodies.zf, zf],
      [bodies.z5ii, z5ii],
    ]) {
      const assembled = makeKit(lens, null, body);
      assert.equal(assembled.weight, total, id);
      assert.equal(assembled.length, length, id);
      assert.equal(assembled.bottom, Math.min(body.bottom, -diameter / 2), id);
    }

    assert.equal(mount.show(kit, focal), length, id);
    assert.equal(mount.visibleParts().length, 1, id);
    const [model] = mount.visibleParts();
    assert.equal(model.position.z, 0, id);
    const bounds = new Box3().setFromObject(model);
    // Measure across the barrel, away from the raised top alignment dot.
    assert.ok(Math.abs(bounds.max.x - bounds.min.x - diameter) < 0.05, id);
    assert.equal(bounds.max.z, length, id);
    assert.equal(mount.show(kit, focal + 10), length, id);
    assert.equal(model.userData.focal, focal, id);
  }
});

test('Manual primes – installed span, weight and separate VM adapter', async () => {
  const { kits } = createInventory(await readGear());
  const expected = {
    'skopar-28+vm-z': [35.3, 921],
    'classic-35': [41.6, 960],
    'septon-40': [32, 915],
    'nokton-40': [53.9, 1061],
    'ttartisan-50': [35, 910],
    'nokton-75': [75.9, 1240],
  };
  for (const [id, [length, weight]] of Object.entries(expected)) {
    const kit = kits.find((k) => k.id === id);
    assert.ok(kit.lens.recommendation);
    assert.equal(kit.lens.manual, true);
    assert.equal(kit.length, length);
    assert.equal(kit.weight, weight);
    assert.equal(makeKit(kit.lens, kit.adapter, bodies.z5ii).weight, weight - 10);
    assert.equal(kit.offset, id.includes('+') ? 11.8 : 0);
  }
  const skopar = kits.find((k) => k.lens.id === 'skopar-28');
  assert.throws(() => makeKit(skopar.lens), /不匹配/);
});

test('M primes default to a matching SHOTEN ring and fit both finishes on both bodies', async () => {
  const { kits } = createInventory(await readGear());
  const primes = [
    ['m-wide', 21, 30, 220],
    ['leica-35', 35, 35.7, 252],
    ['leica-50', 50, 52.8, 377],
  ];
  for (const [model, focal, length, weight] of primes) {
    for (const finish of ['black', 'silver']) {
      const id = model + '-' + finish;
      const choices = kits.filter((kit) => kit.lens.id === id);
      const finishes = [finish, finish === 'black' ? 'silver' : 'black'];
      assert.deepEqual(
        choices.map((kit) => kit.adapter?.id),
        finishes.map((color) => 'shoten-' + color),
        id
      );
      const { lens } = choices[0];
      assert.equal(lens.shelf, 'm');
      assert.equal(lens.mount, 'Leica M');
      assert.equal(lens.finish, finish);
      assert.deepEqual(lens.stops, [focal]);
      assert.equal(lens.length, length);
      assert.equal(lens.weight, weight);
      assert.throws(() => makeKit(lens), /不匹配/);
      for (const [i, { adapter }] of choices.entries()) {
        assert.equal(adapter.finish, finishes[i]);
        assert.equal(adapter.length, 11.8);
        assert.equal(adapter.weight, 110);
        for (const body of [bodies.zf, bodies.z5ii]) {
          const kit = makeKit(lens, adapter, body);
          assert.equal(kit.id, id + '+' + adapter.id);
          assert.equal(kit.offset, 11.8);
          assert.equal(kit.length, length + 11.8);
          assert.equal(kit.weight, body.weight + weight + 110);
        }
      }
    }
  }
});
