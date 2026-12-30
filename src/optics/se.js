import { BufferGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, PI, rad, revolve, satin, TAU } from './primitives.js';

// The two SE grips use completely different dies. The rear one has small
// pyramids interrupted by a nameplate, the control ring has broad flat tops.
// Use individual bevels here to preserve the silhouette of each row.
function tread({ z, pitch, radius, count, depth, width, height, gap = 0 }) {
  const positions = [];
  const step = TAU / count;
  function vertex(theta, r, axial) {
    return [-Math.sin(theta) * r, Math.cos(theta) * r, axial];
  }
  function quad(a, b, c, d) {
    positions.push(...a, ...d, ...c, ...a, ...c, ...b);
  }
  for (let row = 0; row < 3; row++) {
    const center = z + (row + 0.5) * pitch;
    for (let i = 0; i < count; i++) {
      const angle = (i + 0.5) * step;
      if (Math.min(angle, TAU - angle) < gap) continue;
      const corners = (r, da, dz) => [
        vertex(angle - da, r, center - dz),
        vertex(angle - da, r, center + dz),
        vertex(angle + da, r, center + dz),
        vertex(angle + da, r, center - dz),
      ];
      const a = corners(radius - depth, step * 0.5, pitch / 2);
      const b = corners(radius, (width * step) / 2, (height * pitch) / 2);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        quad(a[j], a[k], b[k], b[j]);
      }
      quad(...b);
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new Float32BufferAttribute(positions, 3));
  mesh.setAttribute('uv', new Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  mesh.computeVertexNormals();
  return mesh;
}

function specialEdition(spec, { optic, rim, grooves, sag, tint }) {
  const { length: end, diameter, filter, aperture, stops } = spec;
  const radius = diameter / 2;
  const thread = filter / 2;
  const base = assembly(spec.name);
  const barrel = satin(0x202024, 0.42, 0.42);
  const trim = satin(0x1c1d20, 0.5, 0.33);
  const black = satin(0x090a0c, 0.14, 0.61);
  const grip = satin(0x191a1d, 0.085, 0.56);
  const nickel = satin(0x9b9c9f, 0.8, 0.29);
  const paint = satin(0xf8f6ee, 0.13, 0.4);
  const turn = (mat, ...args) => base(mat, revolve(...args));

  // Rear shoulder and recessed index, measured from the Z flange.
  turn(black, [
    [0, 0],
    [0, 34.26],
    [0.28, 34.38],
    [6.8, 34.42],
    [7.2, 34.02],
    [14.34, 34.02],
    [15, 33],
    [end - 5.4, 32.3],
  ]);
  turn(barrel, [
    [0, 33.9],
    [0.07, 34.63],
    [0.35, 34.96],
    [6.73, 34.96],
    [6.97, 34.76],
    [7.41, 34.29],
    [7.45, 34.04],
  ]);
  base(paint, new SphereGeometry(0.81, 20, 10).scale(1, 0.4, 1).translate(0, 34.96, 3.98));
  const window = (7 * TAU) / 108;
  base(
    trim,
    tread({
      z: 7.42,
      pitch: 2,
      radius: 35.02,
      count: 108,
      depth: 0.88,
      width: 0.105,
      height: 0.12,
      gap: window,
    })
  );
  turn(
    barrel,
    [
      [6.88, 34.4],
      [7.08, 34.9],
      [13.82, 34.9],
      [14.04, 34.33],
    ],
    0,
    -window,
    2 * window
  );
  turn(trim, [
    [13.38, 33.99],
    [13.48, 34.27],
    [14.18, 35],
    [15.68, 35],
    [15.84, 34.92],
  ]);
  // Fluted silver band and black channel separate the small and large grips.
  turn(
    nickel,
    [
      [15.73, 34.84],
      [16.08, 35.18, 0.09],
      [16.37, 35.13, 0.29],
      [18.96, 35.13, 0.29],
      [19.2, 35.12, 0.18],
      [19.65, 34.84],
      [19.65, 33.85],
    ],
    268
  );
  turn(trim, [
    [19.35, 33.4],
    [19.68, 34.02],
    [21.12, 34.02],
    [21.29, 33.85],
    [21.29, 33.08],
  ]);
  turn(barrel, [
    [21.57, 32.95],
    [21.57, 34.12],
    [22.31, 35.12],
    [23.47, 35.12],
    [23.57, 34.85],
    [35.4, 34.85],
    [35.56, 35.12],
    [36.75, 35.12],
    [38.19, 33.68],
    [38.19, 32.75],
  ]);
  base(
    grip,
    tread({
      z: 23.55,
      pitch: 3.96,
      radius,
      count: 72,
      depth: 0.82,
      width: 0.33,
      height: 0.6,
    })
  );

  // The 40 mm adds length at the nose. Neither SE has a hood bayonet.
  turn(trim, [
    [38.1, 33.01],
    [38.24, 33.01],
    [38.4, 33.56],
    [39.86, 33.56],
    [40.08, 33.31],
    [40.08, 32.8],
    [end - 1.47, 31.46],
    [end - 1.41, 31.44],
    [end - 1.41, 27.63],
    [end - 1.26, 27.5],
    [end - 0.2, 27.37],
    [end, 27.15],
    [end, thread + 0.21],
    [end - 0.23, thread],
  ]);
  const seat = end - 3.76;
  turn(black, [
    [end - 0.18, thread + 0.08],
    [seat, thread + 0.08],
    [seat, thread - 0.05],
    [seat - 0.24, thread - 0.36],
    [seat - 0.24, 19.41],
    [seat - 1.41, rim + 0.29],
    [seat - 1.41, rim],
  ]);
  for (let j = 0; j < 4; j++) {
    const z = end - 0.35 - j * 0.75;
    turn(trim, [
      [z, thread + 0.1],
      [z - 0.28, thread - 0.25],
      [z - 0.61, thread + 0.1],
    ]);
  }
  turn(barrel, [
    [seat - 0.22, thread - 0.39],
    [seat - 0.19, 19.53],
    [seat - 0.29, 19.44],
  ]);
  const step = (rim - optic) / grooves;
  const baffle = [[seat - 1.38, rim + 0.32]];
  for (let i = 0; i < grooves; i++) {
    const z = seat - 1.38 - 0.16 * i;
    const r = rim - i * step;
    baffle.push([z, r], [z - 0.03, r - step + 0.15], [z - 0.17, r - step]);
  }
  turn(trim, baffle);
  const glassZ = seat - 1.38 - grooves * 0.16 - 1.48;
  turn(black, [
    [glassZ + 1.59, optic + 0.06],
    [glassZ + 1.32, optic - 0.1],
    [glassZ + 0.1, optic - 0.1],
    [glassZ, optic - 0.56],
  ]);
  const cap = [];
  for (let j = 18; j >= 0; j--) {
    const t = j / 18;
    cap.push([glassZ + sag * (1 - t * t), optic * t]);
  }
  turn(coatedGlass(optic, tint, stops[0] / (2 * aperture * optic)), cap);

  if (typeof document !== 'undefined') {
    const print = engravings();
    const label = stops[0] + 'mm 1:' + aperture;
    print(base, 34.97, 10.47, 0, 23.5, 3.73, label, { font: '500', tracking: 0.32 });
    print(base, 22.39, seat - 0.1, 0, 51, 3.53, 'NIKKOR Z  ' + label + '  SE  ø' + filter, {
      front: true,
      font: '600',
      tracking: 0.19,
    });
    print(base, 22.39, seat - 0.1, PI, 12.16, 3.62, 'Nikon', {
      front: true,
      font: '600',
      tracking: 0.52,
    });
    print(base, 35.03, 3.97, rad(-116), 24.3, 2.6, '∞–' + spec.focus + 'm', { fill: '#c0c1c2' });
  }
  base.finish();
  base.group.userData = { length: end, bottom: -radius, focal: stops[0] };
  return base.group;
}

export function create28SE(spec) {
  return specialEdition(spec, {
    optic: 7.55,
    rim: 16.5,
    grooves: 13,
    sag: 0.98,
    tint: 0x73ac8b,
  });
}

export function create40SE(spec) {
  return specialEdition(spec, {
    optic: 11.48,
    rim: 17.1,
    grooves: 8,
    sag: 1.82,
    tint: 0xb48471,
  });
}
