// Compact Voigtländer Z primes. Modelled with the helicoid at infinity,
// aperture wide open, and the supplied screw-in hood removed.
import { PI, TAU, rad, revolve, assembly, engravings, satin, coatedGlass } from './primitives.js';
import { SphereGeometry } from 'three';

function compactPrime(spec, classic) {
  const add = assembly(spec.name);
  const text = engravings();
  const black = satin(0x18191b, 0.69, 0.33);
  const rim = satin(0x343538, 0.81, 0.26);
  const matte = satin(0x111216, 0.23, 0.52);
  const dark = satin(0x060608, 0.32, 0.47);
  const chrome = satin(0xc3c4c5, 0.84, 0.24);
  const scarlet = satin(0xc52520, 0.26, 0.3);
  const ivory = satin(0xfff9ec, 0.13, 0.48);
  const z = spec.length,
    radius = spec.diameter / 2,
    filter = spec.filter / 2;
  const focusStart = classic ? 13.5 : 11.55;
  const focusEnd = classic ? 25.9 : 21.55;
  const aperture = classic ? 34.1 : 24.1;
  const turn = (m, ...args) => add(m, revolve(...args));
  function band(m, start, end, r, cut = 0.14) {
    const b = Math.min((end - start) * 0.4, cut);
    turn(m, [
      [start, r - b],
      [start + b, r],
      [end - b, r],
      [end, r - b],
    ]);
  }
  function ribs(a, b, r, depth, count, start = 0, span = TAU) {
    turn(
      black,
      [
        [a, r - depth - 0.08],
        [a + 0.16, r - depth, depth * 0.85],
        [a + 0.27, r - depth, depth],
        [b - 0.27, r - depth, depth],
        [b - 0.16, r - depth, depth * 0.85],
        [b, r - depth - 0.08],
      ],
      count,
      start,
      span
    );
  }
  function mark(m, r, h, size) {
    add(m, new SphereGeometry(size, 16, 10).scale(1, 0.47, 1).translate(0, r, h));
  }
  function legend(r, h, arc, w, size, label, fill = '#f6f4ed') {
    text(add, r + 0.054, h, arc / r, w, size, label, { font: '600', fill });
  }
  // Fixed Z bayonet and slim knurled mounting collar.
  const barrel = radius - 1.25;
  turn(chrome, [
    [0, 26.1],
    [0, 31.35],
    [0.3, 31.7],
    [1.45, 31.7],
    [1.6, 31.4],
    [1.64, 29],
  ]);
  band(dark, 1.41, 3.25, 31.5);
  turn(black, [
    [1.55, 31.5],
    [1.64, radius - 0.7],
    [1.89, radius - 0.32],
    [5.85, radius - 0.32],
    [6.15, barrel],
    [6.2, barrel - 1],
  ]);
  ribs(2.48, 5.65, radius - 0.05, 0.43, 148, rad(30), rad(300));
  mark(scarlet, radius - 0.29, 2.58, 0.8);
  band(rim, 5.82, 6.21, barrel + 0.5);
  // Depth-of-field ladder fans out across the fixed collar.
  const stops = classic ? [4, 8, 11, 16] : [4, 8, 11, 16, 22];
  const ring = radius - 0.32;
  for (const sign of [-1, 1])
    stops.forEach((stop, i) => {
      const x = (1.97 + i * 2.68) * sign;
      legend(ring, 3.59, x, 2.75, 1.95, String(stop));
    });
  text(add, ring + 0.07, 5.17, 0, 29, 1.8, (c, w, h) => {
    c.strokeStyle = '#f8f5ef';
    c.lineWidth = 1.9;
    for (const sign of [-1, 1])
      stops.forEach((_, i) => {
        const a = sign * (11 + i * 9.2),
          b = sign * (19.7 + i * 26.8);
        c.beginPath();
        c.moveTo(a, -h * 0.48);
        c.lineTo(a, h * (-0.08 + i * 0.09));
        c.lineTo(b, h * 0.45);
        c.stroke();
      });
    c.fillRect(-1, -h / 2, 2, h);
  });
  // Meter and foot scales rotate with the broad scalloped focusing ring.
  band(dark, 6, focusEnd + 1, barrel - 0.36);
  band(black, 6.41, focusStart + 0.18, barrel, 0.22);
  const digits = classic
    ? [2, 1, 0.7, 0.5, 0.4, 0.35, 0.3, 0.27]
    : [6, 3, 2, 1.3, 1, 0.8, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3];
  const distances = classic
    ? [9, 17, 25, 35, 46, 58, 71, 85]
    : [3.6, 7, 11.1, 16, 21, 26, 33, 42, 49, 57, 67, 81];
  const feet = classic
    ? ['5', '3', '2', '1.5', '1.2', '1', '0.9']
    : ['10', '7', '5', '4', '3', '2.5', '2', '1.5', '1.25', '1'];
  const gold = '#ddbd66';
  const h = (focusStart + 6.35) / 2;
  legend(barrel, h, -18.6, 10.8, 3.85, spec.stops[0] + ' Z');
  legend(barrel, h, -0.1, 5.7, 3.7, '∞');
  legend(barrel, h - 1.1, -7.7, 3.3, 2.18, 'm');
  legend(barrel, h + 1.1, -7.7, 3.3, 2.18, 'ft', gold);
  digits.forEach((d, i) => legend(barrel, h - 1.1, distances[i], 4.1, 2.28, String(d)));
  feet.forEach((f, i) => legend(barrel, h + 1.1, distances[i] + 1.15, 4.3, 2.2, f, gold));
  legend(barrel, h, PI * barrel, 28, 2.6, 'MADE IN JAPAN');
  const grip = radius - 0.08;
  band(black, focusStart, focusEnd, grip - 0.62, 0.35);
  // Separate deeply milled fingertip scallops by fine, vertical flutes.
  const n = classic ? 12 : 14;
  const segment = TAU / n,
    span = segment * 0.585;
  for (let i = 0; i < n; i++) {
    const angle = i * segment;
    ribs(focusStart, focusEnd, grip, 0.48, classic ? 11 : 9, angle - span / 2, span);
    const cut = revolve(
      [
        [focusStart, grip - 0.42],
        [focusStart + 0.3, grip],
        [focusEnd - 0.3, grip],
        [focusEnd, grip - 0.42],
      ],
      0,
      angle + span / 2,
      segment - span
    );
    const pos = cut.getAttribute('position'),
      uv = cut.getAttribute('uv');
    for (let j = 0; j < pos.count; j++) {
      const scale = 1 - 0.05 * Math.sin(PI * uv.getX(j)) ** 2;
      pos.setXY(j, pos.getX(j) * scale, pos.getY(j) * scale);
    }
    cut.computeVertexNormals();
    add(black, cut);
  }
  // The classic has a wider neck behind its aperture ring. The Septon
  // projects its much narrower 52 mm filter thread beyond the grip.
  const opening = classic ? 1.4 : 2;
  const ar = radius - 0.45;
  turn(dark, [
    [focusEnd - 0.3, grip - 0.7],
    [focusEnd + 0.32, barrel],
    [aperture, barrel],
  ]);
  band(black, focusEnd + 0.28, aperture + 1.37, ar);
  const cutoff = classic ? aperture - 1.66 : focusEnd + 0.4;
  if (classic) ribs(focusEnd + 1, cutoff - 0.17, radius, 0.52, 168);
  else ribs(focusEnd + 0.56, aperture + 1.28, radius, 0.54, 120, 0.105, 4.46);
  const marks = classic
    ? ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16']
    : ['2', '2.8', '4', '5.6', '8', '11', '16', '22'];
  marks.forEach((label, i) => legend(ar, aperture, -i * 7.9, 7, 2.95, label));
  band(dark, aperture + 1.32, aperture + 2, ar - 0.56);
  turn(black, [
    [aperture + 1.62, ar - 0.4],
    [aperture + 1.9, ar - 0.07],
    [aperture + 3.47, ar - 0.07],
    [aperture + 3.61, ar - 0.44],
    [aperture + 3.61, filter - 0.1],
  ]);
  mark(ivory, ar - 0.05, aperture + 2.56, 0.55);
  const lip = filter + (classic ? 1.94 : 1.36);
  band(black, aperture + 3.46, z - 0.41, lip);
  band(rim, z - 1.17, z - 0.93, lip + 0.03);
  turn(rim, [
    [z - 0.56, lip - 0.18],
    [z - 0.17, lip],
    [z, lip - 0.15],
    [z, filter + 0.29],
    [z - 0.1, filter],
  ]);
  const seat = z - (classic ? 3.35 : 3.68);
  const threads = [[z, filter + 0.14]];
  for (let i = 0; i < 5; i++)
    threads.push([z - 0.24 - 0.62 * i, filter - 0.22], [z - 0.53 - 0.62 * i, filter + 0.09]);
  threads.push([seat, filter], [seat, filter - 4.72]);
  turn(matte, threads);
  const frontLabel = (angle, width, label, flip = false) => {
    text(add, filter - 2.45, seat + 0.06, angle, width, 2.97, label, {
      tracking: 0.45,
      front: true,
      flip,
      font: '600',
    });
  };
  frontLabel(
    classic ? 1.04 : 2.17,
    classic ? 43 : 35,
    classic ? 'NOKTON CLASSIC' : 'VOIGTLÄNDER',
    !classic
  );
  frontLabel(classic ? -1.05 : -2.14, classic ? 35 : 27, classic ? '35mm F1.4' : '40mm F2', !classic);
  frontLabel(classic ? PI : 0, classic ? 40 : 27, classic ? 'VOIGTLÄNDER' : 'SEPTON', classic);
  const lensRadius = classic ? 16.35 : 10.18;
  const rings = [[seat, filter - 4.56]];
  for (let i = 0; i < 10; i++) {
    const x = filter - 4.72 - ((filter - 5.3 - lensRadius) * i) / 10;
    rings.push([seat - 0.1 - i * 0.32, x], [seat - 0.44 - i * 0.32, x - 0.14]);
  }
  const edgeZ = seat - 3.95;
  rings.push([edgeZ, lensRadius + 0.38], [edgeZ, lensRadius - 0.1]);
  turn(black, rings);
  const glass = Array.from({ length: 21 }, (_, i) => {
    const t = 1 - i / 20;
    return [edgeZ + (classic ? 3 : 2.18) * (1 - t * t), lensRadius * t];
  });
  turn(
    coatedGlass(lensRadius, classic ? 0x8ba4d3 : 0xbc7ed6, spec.stops[0] / (2 * opening * lensRadius)),
    glass
  );
  add.finish();
  add.group.userData.length = z;
  add.group.userData.focal = spec.stops[0];
  return add.group;
}

export const createClassic35 = (spec) => compactPrime(spec, true);
export const createSepton40 = (spec) => compactPrime(spec, false);
