// Native Nikon Z NOKTON lenses at infinity and full aperture, without hoods.
// The two lenses have similar controls but different machining and scale pitches.
import { SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, rad, revolve, satin } from './primitives.js';

const white = '#fbfaf4';
const feet = '#ead568';

// The grip is cut into alternating smooth concave scoops and raised fluted
// lands. Preserve this relief in silhouette, even in the side-on comparison.
function focusRing(start, end, radius, repeats) {
  const pitch = 16;
  const teeth = repeats * pitch;
  const profile = [
    [start, radius - 1.9],
    [start + 0.1, radius - 0.53, 0.16],
    [start + 0.37, radius - 0.38, 0.38],
    [end - 0.37, radius - 0.38, 0.38],
    [end - 0.1, radius - 0.53, 0.16],
    [end, radius - 1.9],
  ];
  const ring = revolve(profile, teeth);
  const p = ring.attributes.position;
  for (let i = 0; i <= teeth * 6; i++) {
    const phase = (i % (pitch * 6)) / (pitch * 6);
    const d = Math.abs(phase - 0.5);
    if (d > 0.23) continue;
    const strength = Math.min(1, (0.23 - d) / 0.035);
    const r = radius - 1.24 + 17 * d * d;
    for (let j = 1; j < profile.length - 1; j++) {
      const k = i * profile.length + j;
      const x = p.getX(k),
        y = p.getY(k);
      const edge = j === 1 || j === 4 ? 0.28 : 0;
      const scale = 1 + strength * ((r - edge) / Math.hypot(x, y) - 1);
      p.setXY(k, x * scale, y * scale);
    }
  }
  ring.computeVertexNormals();
  return ring;
}

function nokton(spec, design) {
  const { length, diameter, filter, aperture, stops } = spec;
  const [focal] = stops;
  const { index, focus, rim, iris, optic, sag, tint, scale, feetScale, meters, stopsOnRing, marks } =
    design;
  const radius = diameter / 2;
  const barrel = assembly(spec.name);
  const print = engravings();
  const lacquer = satin(0x1c1b1f, 0.57, 0.36);
  const cut = satin(0x28272b, 0.69, 0.32);
  const anodized = satin(0x1f1e22, 0.56, 0.41);
  const baffle = satin(0x0e0d11, 0.16, 0.59);
  const steel = satin(0xa9a8a5, 0.91, 0.23);
  const dot = (r, z, size, color) =>
    barrel(
      satin(color, 0.16, 0.32),
      new SphereGeometry(size, 20, 10).scale(1, 0.24, 1).translate(0, r, z)
    );
  const turn = (material, profile, teeth = 0) => barrel(material, revolve(profile, teeth));
  function ridges(a, b, r, n, depth) {
    turn(
      cut,
      [
        [a, r - 1.5],
        [a + 0.07, r - depth, depth * 0.4],
        [a + 0.28, r - depth, depth],
        [b - 0.28, r - depth, depth],
        [b - 0.07, r - depth, depth * 0.4],
        [b, r - 1.5],
      ],
      n
    );
  }

  // Recess the metal bayonet and registration dot under the stepped shoulder.
  const rear = design.rear;
  turn(steel, [
    [0, 0],
    [0, 26.5],
    [0.28, 26.65],
    [2.05, 26.65],
    [2.2, 26.5],
  ]);
  turn(baffle, [
    [2.16, 26.24],
    [2.18, 31],
    [2.42, 31],
    [2.5, 28.2],
    [length - 10, 28.2],
  ]);
  turn(lacquer, [
    [2.24, 26.24],
    [2.38, rear - 0.64],
    [2.75, rear - 0.42],
    [5.4, rear - 0.42],
    [5.42, rear - 0.75],
    [7.12, rear - 0.75],
    [7.2, rear - 0.25],
    [8.25, index.r],
    [index.end - 0.16, index.r],
    [index.end, index.r - 0.26],
  ]);
  ridges(5.3, 7.3, rear, 240, 0.25);
  dot(rear - 0.41, 3.98, 1.04, 0xca1b2b);

  // Depth-of-field graduations bend toward the center near the distance ring.
  const half = marks.at(-1)[2] + 2.6;
  const dofHeight = index.end - 8.5;
  print(barrel, index.r + 0.07, 8.36 + dofHeight / 2, 0, half * 2, dofHeight, (c, w, h) => {
    c.fillStyle = c.strokeStyle = white;
    c.lineWidth = 2;
    c.font = '500 22px Arial, sans-serif';
    for (const side of [-1, 1])
      for (const [label, inner, outer] of marks) {
        c.beginPath();
        c.moveTo(side * inner * 10, -h / 2 + 2);
        c.lineTo(side * inner * 10, -h / 2 + 12);
        c.lineTo(side * outer * 10, h / 2 - 25);
        c.stroke();
        c.fillText(label, side * outer * 10, h / 2 - 11, 27);
      }
    c.beginPath();
    c.arc(0, -h / 2 + 22, 6.7, 0, Math.PI * 2);
    c.fill();
  });

  // The distance and aperture scales are printed upright when viewed from
  // behind the camera. The yellow scale is in feet and the white one in m.
  const rd = index.r + 0.1;
  turn(anodized, [
    [index.end + 0.12, rd - 0.35],
    [index.end + 0.3, rd],
    [focus.a - 0.36, rd],
    [focus.a - 0.12, rd - 0.2],
  ]);
  const zd = (index.end + focus.a) / 2;
  function legend(label, offset, y, w, h, fill = white) {
    print(barrel, rd + 0.075, zd + y, offset / rd, w, h, label, { fill, font: '500' });
  }
  legend(focal + 'z', -18.8, 0, 9.7, 4.05, '#dfdeda');
  legend('ft', -7.6, 1.35, 4.2, 2.75, feet);
  legend('m', -7.6, -1.4, 4.2, 2.75);
  legend('∞', 0, 0.15, 5.25, 4.5);
  print(barrel, rd + 0.085, zd - 1.6, 0, 5, 1.6, (c) => {
    c.fillRect(-scale * 10, 3, scale * 10, 2);
    c.fillRect(-1, -4, 2, 9);
  });
  for (const [mark, x] of feetScale) legend(mark, x, 1.35, 4.55, 2.66, feet);
  for (const [mark, x] of meters) legend(mark, x, -1.4, 4.5, 2.79);

  const rf = focus.r;
  turn(lacquer, [
    [focus.a - 0.03, rd - 0.6],
    [focus.a, rf - 1.5],
    [focus.b, rf - 1.5],
    [focus.b + 0.1, rd],
    [iris.a - 0.16, rd],
    [iris.a, rd - 0.22],
  ]);
  barrel(cut, focusRing(focus.a, focus.b, rf, design.repeats));
  if (iris.step) {
    turn(cut, [
      [iris.step - 0.13, rd - 0.2],
      [iris.step, rd + 0.08],
      [iris.step + 0.26, rd + 0.08],
      [iris.step + 0.42, rd - 0.2],
    ]);
  }

  // Separate thin aperture wheel with a fixed white index on the front collar.
  const ra = iris.r;
  ridges(iris.a, iris.b, radius, 216, 0.33);
  turn(anodized, [
    [iris.a + 0.01, rd - 0.85],
    [iris.a + 0.27, ra],
    [iris.b - 0.22, ra],
    [iris.b + 0.05, ra],
    [rim.a - 0.17, ra],
    [rim.a, ra - 0.24],
    [rim.a, ra - 1.45],
  ]);
  const za = (iris.b + rim.a) / 2;
  for (const [label, x] of stopsOnRing) {
    print(barrel, ra + 0.075, za, x / ra, 5.7, 3.2, label, { font: '500', fill: white });
  }
  if (iris.elbow)
    print(barrel, ra + 0.096, za + 0.77, 0, 2, 1.96, (c) => {
      c.fillRect(-1, -7, 2, 14);
      c.fillRect(-1, 5, 9, 2);
    });
  const thread = filter / 2;
  const face = length - 3.5;
  const collar = thread + 1.55;
  const lip = [
    [rim.a + 0.15, ra - 1.8],
    [rim.a + 0.26, rim.r],
  ];
  if (rim.step) lip.push([rim.step - 0.18, rim.r], [rim.step, rim.r - 0.15], [rim.step, collar]);
  lip.push(
    [length - 0.19, collar],
    [length, collar - 0.2],
    [length, thread + 0.19],
    [length - 0.19, thread],
    [face, thread]
  );
  turn(lacquer, lip);
  dot(rim.r + 0.015, rim.a + 1.93, 0.64, 0xf9f5e9);

  // Screw-in filter threads, three radial inscriptions, stepped optical trap.
  for (let j = 0; j < 4; j++) {
    const z = length - 0.35 - j * 0.75;
    turn(cut, [
      [z, thread + 0.04],
      [z - 0.24, thread - 0.23],
      [z - 0.56, thread + 0.04],
    ]);
  }
  const ledge = thread - 3.7;
  turn(anodized, [
    [face + 0.03, thread + 0.06],
    [face, thread - 0.29],
    [face, ledge],
    [face - 0.24, ledge - 0.16],
  ]);
  for (const [name, a, w] of [
    ['VOIGTLÄNDER', 0, 30],
    ['NOKTON', -120, 19],
    [focal + 'mm F' + aperture, 120, 26],
  ]) {
    print(barrel, thread - 1.94, face + 0.062, rad(a), w, 2.75, name, {
      front: true,
      font: '600',
      tracking: 0.35,
      fill: white,
    });
  }
  const steps = 6;
  const flutes = [];
  for (let j = 0; j <= steps; j++) {
    const r = ledge - ((ledge - optic) * j) / steps;
    const z = face - 0.18 - j * 0.36;
    flutes.push([z + 0.18, r], [z, r - 0.13], [z - 0.31, r - 0.13]);
  }
  turn(baffle, flutes);
  const z0 = face - 0.18 - steps * 0.36 - 0.3;
  const dome = [];
  for (let j = 24; j >= 0; j--) {
    const u = j / 24;
    dome.push([z0 + sag * (1 - u * u), optic * u]);
  }
  turn(coatedGlass(optic, tint, focal / (2 * aperture * optic)), dome);
  barrel.finish();
  Object.assign(barrel.group.userData, { length, focal, bottom: -radius });
  return barrel.group;
}

export function createNokton40(spec) {
  return nokton(spec, {
    rear: 33.85,
    index: { r: 31.34, end: 15.4 },
    focus: { a: 22.75, b: 38.2, r: 33.19 },
    iris: { a: 42.2, b: 45.55, r: 32.1, elbow: true },
    rim: { a: 50.04, r: 30.55 },
    optic: 19.3,
    sag: 3.48,
    tint: 0xd39a70,
    repeats: 14,
    scale: 1.25,
    marks: [
      ['4', 0.89, 1.58],
      ['8', 1.88, 4.05],
      ['16', 3.8, 6.85],
      ['22', 5.68, 10.54],
    ],
    feetScale: [
      ['10', 5.9],
      ['7', 9.08],
      ['5', 12.8],
      ['4', 16.45],
      ['3', 22.25],
      ['2.5', 27.5],
      ['2', 35.6],
      ['1.7', 43],
      ['1.5', 50.6],
      ['1.2', 67],
      ['1', 87.8],
    ],
    meters: [
      ['5', 3.77],
      ['3', 6.47],
      ['2', 9.88],
      ['1.3', 15.62],
      ['1', 20.73],
      ['0.8', 26],
      ['0.7', 30.77],
      ['0.6', 36.5],
      ['0.5', 45],
      ['0.4', 60.8],
      ['0.35', 73],
      ['0.3', 89.5],
    ],
    stopsOnRing: [
      ['1.2', 2.4],
      ['1.4', -3.86],
      ['2', -13.48],
      ['2.8', -23.1],
      ['4', -32.72],
      ['5.6', -42.34],
      ['8', -51.96],
      ['11', -61.58],
      ['16', -71.2],
      ['22', -80.82],
    ],
  });
}

export function createNokton75(spec) {
  return nokton(spec, {
    rear: 33.65,
    index: { r: 33.25, end: 15.9 },
    focus: { a: 23.47, b: 46.85, r: 36.13 },
    iris: { a: 57.1, b: 61.28, r: 35.32, step: 52.45 },
    rim: { a: 65.72, r: 33.91, step: 69.58 },
    optic: 25.77,
    sag: 4.32,
    tint: 0x8187bc,
    repeats: 14,
    scale: 2.16,
    marks: [
      ['8', 1.35, 2.11],
      ['11', 2.1, 5.53],
      ['16', 2.96, 8.88],
      ['22', 4.03, 12.75],
      ['32', 5.59, 16.6],
    ],
    feetScale: [
      ['15', 5.7],
      ['10', 8.99],
      ['7', 13.19],
      ['5', 19.21],
      ['4', 25.06],
      ['3', 35.64],
      ['2.5', 45.8],
      ['2', 62.4],
      ['1.7', 80.6],
    ],
    meters: [
      ['5', 5.17],
      ['3', 9.15],
      ['2', 14.25],
      ['1.5', 20.03],
      ['1.2', 26.21],
      ['1', 32.9],
      ['0.9', 37.73],
      ['0.8', 44.13],
      ['0.7', 52.99],
      ['0.6', 65.4],
      ['0.55', 74],
      ['0.5', 85],
    ],
    stopsOnRing: [
      ['1.5', 0],
      ['2', -8.23],
      ['2.8', -17.82],
      ['4', -27.41],
      ['5.6', -37],
      ['8', -46.59],
      ['11', -56.18],
      ['16', -65.77],
      ['22', -75.36],
      ['32', -84.95],
    ],
  });
}
