import inventory from 'zf:gear';
import { bodies } from './gear/bodies.js';
import { makeKit } from './gear/registry.js';

export const { lenses, kits: catalog } = inventory;
// Lens and adapter preferences are shared across bodies. Keep slot choices
// independent without duplicating the lens list or its thumbnail images.
const byBody = new Map(
  Object.values(bodies).map((body) => [
    body.id,
    catalog.map(({ lens, adapter }) => ({ ...makeKit(lens, adapter, body), body })),
  ])
);
export const kitOnBody = (id, index) => byBody.get(id)[index];
export const kitAt = (slot = 'a', index = state[slot]) => kitOnBody(state.body[slot], index);
export const shelfFor = (lens) => lens.shelf ?? (lens.recommendation ? 'manual' : 'own');
export const shelves = Object.fromEntries(
  ['own', 'manual', 'm']
    .map((id) => [id, lenses.filter((l) => shelfFor(l) === id)])
    .filter(([, items]) => items.length)
);
const firstPick = shelves.manual?.[0] ?? shelves.m?.[0];
// Keep zooms out of the prime contact sheet so a 315 mm telephoto
// doesn't make a compact prime too small to inspect.
export const isNikkor = (lens) => lens.name.startsWith('NIKKOR Z ');
export const nikonPrimes = (shelves.own ?? [])
  .filter((l) => isNikkor(l) && l.stops.length === 1)
  .sort((a, b) => a.stops[0] - b.stops[0]);
if (shelves.own?.every(isNikkor))
  shelves.own.sort(
    (a, b) => Number(b.stops.length > 1) - Number(a.stops.length > 1) || a.stops[0] - b.stops[0]
  );
export const lensName = (i) =>
  catalog[i].lens.name + (catalog[i].adapter ? ' · ' + catalog[i].adapter.name : '');
export function kitIndex(lensId, adapterId) {
  return catalog.findIndex(
    (kit) => kit.lens.id === lensId && (adapterId === undefined || kit.adapter?.id === adapterId)
  );
}
export const lensIndex = (i) => lenses.findIndex((l) => l.id === catalog[i].lens.id);
export const chosenKit = (lens) => state.preferred.get(lens.id) ?? kitIndex(lens.id);
export const focalAt = (i) => state.focal.get(catalog[i].lens.id);
export const dials = {
  modeDial: {
    label: '拍摄模式',
    name: '拍摄模式',
    index: 0,
    values: ['A', 'M', 'U3', 'U2', 'U1', 'AUTO', 'P', 'S'],
  },
  shutterDial: {
    label: '快门',
    name: '快门速度',
    index: 6,
    values: [8000, 4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2]
      .map((n) => '1/' + n)
      .concat(['1″', '2″', '4″', 'B', 'T', 'X', '1/3 STEP']),
  },
  isoDial: {
    label: 'ISO',
    name: 'ISO 感光度',
    index: 0,
    values: ['100', '200', '400', '800', '1600', '3200', '6400', '12800', '25600', '51200', '64000', 'C'],
  },
  evDial: {
    label: '曝光补偿',
    name: '曝光补偿',
    index: 9,
    values: Array.from(
      { length: 19 },
      (_, i) => (i > 9 ? '+' : '') + Number(((i - 9) / 3).toFixed(1))
    ).concat(['C']),
  },
};
export const views = [
  ['斜视', -35, 13],
  ['正面', 0, 0],
  ['侧面', 90, 0],
  ['俯视', 180, 89.97],
  ['背面', 180, 0],
];
export const scenes = ['冷调柔光', '蓝调时刻', '午后白墙', '落日剧场'];
// Only look up installed gear. A shared link never downloads external data.
const query = new URLSearchParams(location.search);
const requestedLineup = query.get('lineup') === '1';
const initialBody = Object.hasOwn(bodies, query.get('body')) ? query.get('body') : 'zf';
const initialKit = Math.max(
  0,
  kitIndex(
    query.get('lens') ?? (requestedLineup ? firstPick?.id : null),
    query.get('adapter') ?? undefined
  )
);
export const lineupOnOpen =
  requestedLineup &&
  (!!catalog[initialKit].lens.recommendation ||
    nikonPrimes.some((l) => l.id === catalog[initialKit].lens.id));
const secondKit = lenses.length > 1 ? kitIndex(lenses[1].id) : 1;
const compareBodies = initialBody !== 'zf' || catalog.length === 1;
export const state = {
  mode: 'fit',
  body: { a: initialBody, b: initialBody === 'zf' && catalog.length === 1 ? 'z5ii' : 'zf' },
  a: initialKit,
  b: compareBodies ? initialKit : initialKit === secondKit ? 0 : secondKit,
  split: 0.5,
  outline: false,
  focal: new Map(lenses.map((l) => [l.id, l.stops[0]])),
  shelf: {
    own: shelves.own?.[0],
    manual: shelves.manual?.find((l) => l.id === 'septon-40') ?? shelves.manual?.[0],
    m: shelves.m?.find((l) => l.id === 'leica-35-black') ?? shelves.m?.[0],
  },
  preferred: new Map([[catalog[initialKit].lens.id, initialKit]]),
  view: 0,
  yaw: views[0][1],
  pitch: views[0][2],
  zoom: 1,
  x: 0,
  y: 0,
  scene: 0,
  azimuth: -45,
  altitude: 42,
  power: 100,
  exposure: 0,
  reflect: 100,
  rotate: false,
  measure: false,
  grid: false,
  tool: 'rotate',
  lightsPick: false,
};
