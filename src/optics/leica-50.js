import { ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, rad, revolve, satin } from './primitives.js';

// Summilux-M 50 ASPH. 11728 / 11729, 0.45 m version. Infinity, wide open.
// The 1:1 drawing on p. 2 of Leica's data sheet shows ~6.5 mm of the
// 59.3 mm optical assembly behind the flange and inside the adapter.
export function createLeica50(lens) {
  const { length, diameter, filter, finish, color } = lens;
  const max = diameter / 2;
  const silver = finish === 'silver';
  const body = assembly(lens.name);
  const turn = (material, ...args) => body(material, revolve(...args));
  const shell = satin(color, silver ? 0.87 : 0.53, silver ? 0.29 : 0.4);
  const cut = satin(silver ? 0x89898b : 0x222225, silver ? 0.83 : 0.6, 0.32);
  const steel = satin(0xb6b6b8, 0.92, 0.23);
  const dark = satin(0x0c0c0e, 0.23, 0.61);
  const black = satin(0x19191b, 0.53, 0.36);

  // Bright mount edge, bevel, depth-of-field scale and broad focus collar.
  turn(steel, [
    [0, 0],
    [0, 25.27],
    [0.12, 25.5],
    [0.62, 25.5],
    [0.69, 25.3],
  ]);
  turn(dark, [
    [0.67, 25],
    [0.67, 25.42],
    [5.8, 25.42],
    [6, 28.7],
    [29.27, 28.7],
    [29.5, 27],
    [38, 27],
  ]);
  const r = max - 0.32;
  turn(shell, [
    [0.68, 25.28],
    [0.73, 25.78],
    [0.95, 25.99],
    [2.75, 25.99],
    [5.76, r],
    [15.73, r],
    [15.89, r - 0.18],
    [15.89, r - 0.5],
  ]);
  turn(shell, [
    [16, r - 0.52],
    [16, r - 0.16],
    [16.14, r],
    [29.33, r],
    [29.57, r - 0.5],
    [29.57, 27.33],
    [30.48, 27.33],
  ]);
  for (const angle of [-90, 90]) {
    turn(
      cut,
      [
        [5.88, r - 0.15],
        [6.08, r - 0.08, 0.29],
        [15.6, r - 0.08, 0.29],
        [15.8, r - 0.15],
      ],
      24,
      rad(angle - 15),
      rad(30)
    );
  }
  const dot = (material, radius, angle, z, size) =>
    body(
      material,
      new SphereGeometry(size, 20, 10).scale(1, 0.45, 1).translate(0, radius, z).rotateZ(rad(angle))
    );
  dot(satin(0xc71b20, 0.14, 0.31), r, 65, 10.25, 1.38);

  // Both finishes have a black saddle, tapered toward the fingertip.
  const saddle = new Shape();
  saddle.moveTo(-8.25, 26.9);
  saddle.lineTo(-7.85, 34.49);
  saddle.quadraticCurveTo(-7.76, 35.35, -6.96, 34.57);
  saddle.quadraticCurveTo(0, 28.09, 6.96, 34.57);
  saddle.quadraticCurveTo(7.76, 35.35, 7.85, 34.49);
  saddle.lineTo(8.25, 26.9);
  saddle.closePath();
  const finger = new ExtrudeGeometry(saddle, {
    depth: 7.38,
    curveSegments: 12,
    bevelSize: 0.36,
    bevelThickness: 0.34,
    bevelSegments: 3,
  });
  const vertices = finger.attributes.position;
  for (let i = 0; i < vertices.count; ++i) {
    const rise = Math.max(0, vertices.getY(i) - r);
    vertices.setZ(i, vertices.getZ(i) * (1 - 0.041 * rise));
  }
  finger.computeVertexNormals();
  const grip = satin(0x202023, 0.1, 0.49);
  body(grip, finger.translate(0, 0, 16.82).rotateZ(rad(132.5)));
  turn(
    grip,
    [
      [16.39, r - 0.18],
      [16.65, r + 0.06, 0.44],
      [24.21, r + 0.06, 0.44],
      [24.49, r - 0.18],
    ],
    23,
    rad(109.5),
    rad(46)
  );

  // The front wheel has a smooth numbered sector at the top. The ridges
  // wrap around the underside and end just before the 1.4 and 16 engravings.
  turn(shell, [
    [30.45, 27.19],
    [30.45, 27.52],
    [30.94, 28.96],
    [35.18, 28.96],
    [35.39, 28.72],
    [35.39, 27.83],
    [35.78, 27.83],
  ]);
  turn(
    cut,
    [
      [30.88, 28.85],
      [31.04, 28.89, 0.41],
      [35.1, 28.89, 0.41],
      [35.27, 28.85],
    ],
    131,
    rad(111.5),
    rad(238.5)
  );
  const collar = 28.54;
  turn(cut, [
    [35.72, 27.65],
    [35.72, 28.31],
    [35.94, collar],
    [37.32, collar],
    [37.57, 28.29],
    [37.57, 26.35],
  ]);
  dot(silver ? black : satin(0xf6f6f2, 0.11, 0.39), collar, 0, 36.6, 0.49);

  // Integrated hood retracted around the black E46 filter socket.
  const thread = filter / 2;
  const seat = length - 5.65;
  turn(shell, [
    [37.48, 26.54],
    [37.65, 26.82],
    [length - 0.32, 26.82],
    [length - 0.07, 26.62],
    [length, 26.46],
    [length, 26.11],
    [length - 0.21, 25.94],
    [length - 0.83, 25.94],
  ]);
  turn(black, [
    [length - 0.79, 26.02],
    [length - 0.8, 25.67],
    [length - 1.83, 25.49],
    [length - 1.83, 24.98],
    [length - 0.34, 24.98],
    [length - 0.15, 24.73],
    [length - 0.15, thread + 0.32],
    [length - 0.52, thread],
    [seat + 0.82, thread],
    [seat + 0.6, thread - 0.22],
    [seat, thread - 0.22],
    [seat, 19.63],
    [seat - 0.15, 19.45],
  ]);
  for (let i = 0; i < 6; ++i) {
    const z = length - 0.52 - i * 0.74;
    turn(dark, [
      [z, thread + 0.02],
      [z - 0.28, thread - 0.24],
      [z - 0.55, thread + 0.02],
    ]);
  }
  const optic = 18.4;
  turn(dark, [
    [seat - 0.09, 19.52],
    [seat - 0.41, 19.24],
    [seat - 0.41, 19.06],
    [seat - 1.0, 18.97],
    [seat - 1.23, 18.48],
    [seat - 1.28, 18.23],
    [seat - 2.77, 18.23],
  ]);
  const dome = [];
  for (let j = 24; j >= 0; --j) {
    const u = j / 24;
    dome.push([length - 4.38 - 3.93 * u * u, optic * u]);
  }
  turn(coatedGlass(optic, 0x778fc6, lens.stops[0] / (2 * lens.aperture * optic)), dome);
  if (typeof document !== 'undefined') scales(body, silver, r, seat);
  body.finish();
  body.group.userData = { focal: lens.stops[0], length, bottom: -max };
  return body.group;
}

function scales(body, silver, r, seat) {
  const print = engravings();
  const ink = silver ? '#17171b' : '#f3f2f0';
  const accent = silver ? '#ae1716' : '#ffc342';
  const mark = (angle, z, label, width, height, fill = ink) =>
    print(body, r + 0.064, z, rad(angle), width, height, label, { fill, font: '500' });
  mark(-39.5, 10.12, '50', 6.6, 5.7, accent);
  // Depth-of-field lines converge on the central infinity index.
  mark(
    0,
    13.15,
    (c, w, h) => {
      c.strokeStyle = ink;
      c.lineWidth = 1.85;
      for (const side of [-1, 1]) {
        for (const [a, b] of [
          [5, 11],
          [11, 30],
          [25, 61],
          [34, 95],
          [50, 136],
        ]) {
          c.beginPath();
          c.moveTo(side * a, -h / 2);
          c.lineTo(side * a, -6);
          if (a === 5) c.lineTo(side * 14, 10);
          c.lineTo(side * b, h / 2);
          c.stroke();
        }
      }
      c.beginPath();
      c.moveTo(0, -h / 2);
      c.lineTo(0, 7);
      c.stroke();
      c.beginPath();
      c.moveTo(0, 4);
      c.lineTo(-9, 13);
      c.lineTo(9, 13);
      c.fill();
    },
    28.3,
    4.85
  );
  mark(0, 9.36, '2', 2.1, 3.13);
  for (const side of [-1, 1]) {
    for (const [i, label] of ['4', '8', '11', '16'].entries())
      mark(side * [5.94, 12.06, 18.8, 26.89][i], 9.36, label, 3.45, 3.13);
  }
  mark(14.5, 22.06, 'feet', 6.62, 3.04, accent);
  mark(13, 18.57, 'm', 2.9, 3.04);
  for (const [a, label] of [
    [0, '∞'],
    [11.3, '5'],
    [19.1, '3'],
    [29.2, '2'],
    [39.6, '1.5'],
    [50.9, '1.2'],
    [62.1, '1'],
    [79.2, '0.8'],
    [92, '0.7'],
    [110, '0.6'],
    [135.5, '0.5'],
    [152, '0.45'],
  ])
    mark(-a, 18.57, label, 4.89, label === '∞' ? 4.3 : 3.1);
  for (const [a, label] of [
    [0, '∞'],
    [7.4, '25'],
    [19, '10'],
    [32, '6'],
    [39.1, '5'],
    [49.6, '4'],
    [57, '3.5'],
    [68.5, '3'],
    [83.7, '2.5'],
    [108, '2'],
    [149, '1.5'],
  ])
    mark(-a, 22.06, label, 4.34, label === '∞' ? 4.3 : 3.1, accent);
  for (const [i, label] of ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'].entries())
    mark(i * 14.3, 33.03, label, 4.4, 3.16);

  // Read the lower arc from left to right when facing the front element.
  for (const [a, text, width] of [
    [0, 'LEICA', 9.7],
    [-68, 'E46', 6.3],
    [180, 'SUMMILUX-M 1:1.4/50 ASPH.', 46.2],
  ])
    print(body, 21.16, seat + 0.06, rad(a), width, 2.46, text, {
      front: true,
      flip: a === 180,
      tracking: 0.5,
      fill: '#efefed',
    });
}
