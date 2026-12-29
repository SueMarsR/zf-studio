import { SphereGeometry, CylinderGeometry, BoxGeometry } from 'three';
import { PI, rad, satin, assembly, revolve, engravings, coatedGlass } from './primitives.js';

// Narrow, square-cut numerals on the aperture ring and the focus scale.
function digits(value) {
  const strokes = [
    'abcedf',
    'bc',
    'abged',
    'abgcd',
    'fgbc',
    'afgcd',
    'afgecd',
    'abc',
    'abcdefg',
    'abfgcd',
  ];
  return (c, w, h) => {
    const chars = [...String(value)];
    const width = chars.reduce((n, ch) => n + (ch === '.' ? 0.28 : ch === '1' ? 0.38 : 0.68), 0);
    const em = Math.min(h * 0.89, (w * 0.96) / width);
    c.scale(em, em);
    c.translate(-width / 2, -0.5);
    for (const ch of chars) {
      if (ch === '.') {
        c.fillRect(0.035, 0.83, 0.16, 0.16);
        c.translate(0.28, 0);
      } else if (ch === '1') {
        c.fillRect(0.12, 0, 0.115, 1);
        c.fillRect(0.05, 0, 0.18, 0.105);
        c.translate(0.38, 0);
      } else {
        const bars = strokes[+ch];
        for (const [id, x, y] of [
          ['a', 0.08, 0],
          ['g', 0.08, 0.445],
          ['d', 0.08, 0.89],
        ])
          if (bars.includes(id)) c.fillRect(x, y, 0.52, 0.11);
        for (const [id, x, y] of [
          ['f', 0.08, 0],
          ['b', 0.49, 0],
          ['e', 0.08, 0.445],
          ['c', 0.49, 0.445],
        ])
          if (bars.includes(id)) c.fillRect(x, y, 0.11, 0.555);
        c.translate(0.68, 0);
      }
    }
  };
}

export function createTT50(spec) {
  const lens = assembly(spec.name),
    print = engravings();
  const barrel = satin(0x212123, 0.58, 0.39);
  const grip = satin(0x1c1b1d, 0.61, 0.36);
  const rim = satin(0x29292b, 0.72, 0.32);
  const black = satin(0x0c0c0d, 0.14, 0.59);
  const silver = satin(0xcac9c7, 0.9, 0.28);
  const red = satin(0xd92112, 0.18, 0.25);
  const turn = (mat, rows, teeth) => lens(mat, revolve(rows, teeth));

  // The black Z-mount model has a bright metal flange, a flared base and
  // two straight-cut rings with very different widths. Set focus to infinity.
  const r = spec.diameter / 2;
  turn(black, [
    [0, 0],
    [0, 26],
    [4, 26],
    [4, 25],
    [31, 21],
  ]);
  turn(silver, [
    [0, 26],
    [0.06, r - 0.4],
    [0.23, r - 0.1],
    [2.27, r - 0.1],
    [2.46, r - 0.35],
    [2.46, 26],
  ]);
  turn(barrel, [
    [2.39, 26],
    [2.46, r - 0.23],
    [2.6, r],
    [4.57, r],
    [4.7, r - 0.15],
    [5.8, 27.1],
    [5.96, 27.04],
    [9.82, 27.04],
    [9.97, 26.9],
    [9.97, 25.96],
  ]);
  turn(black, [
    [9.8, 26.82],
    [10.26, 26.82],
  ]);
  turn(barrel, [
    [10.05, 26.87],
    [10.17, 27.05],
    [13.34, 27.71],
    [13.51, 27.71],
  ]);
  turn(
    grip,
    [
      [13.34, 27.68],
      [13.57, 28.13, 0.32],
      [13.78, 28.16, 0.42],
      [22.53, 28.16, 0.42],
      [22.66, 28.13, 0.31],
      [23.83, 26.66],
      [23.96, 25.77],
    ],
    176
  );
  turn(black, [
    [23.88, 25.87],
    [24.14, 25.87],
  ]);
  turn(barrel, [
    [24.02, 25.76],
    [24.1, 26.04],
    [26.57, 26.04],
    [26.75, 25.91],
  ]);
  turn(
    grip,
    [
      [26.55, 25.99],
      [26.66, 26.38, 0.15],
      [26.85, 26.4, 0.32],
      [28.15, 26.4, 0.32],
      [28.32, 26.38, 0.15],
      [28.52, 25.88],
    ],
    152
  );
  turn(rim, [
    [28.4, 25.9],
    [28.65, 24.03],
    [31.37, 22.62],
    [31.44, 22.07],
    [31.44, 21.83],
  ]);

  // Depth of field straddles the index triangle at the back of the lens.
  print(lens, 27.12, 7.78, rad(-31), 4.52, 3.07, digits(50));
  print(lens, 27.12, 7.84, rad(47), 10.8, 2.61, 'TTArtisan', { font: 'italic 500' });
  print(lens, 27.12, 8, 0, 20.6, 3.58, (c, w, h) => {
    const x = w / 20.6;
    for (const side of [-1, 1]) {
      for (const pos of [1.4, 3.1, 5.9, 8.62])
        c.fillRect(x * (side * pos - 0.12), -h * 0.49, 0.23 * x, h * 0.42);
    }
    c.beginPath();
    c.moveTo(-0.14 * x, -h * 0.49);
    for (const [a, b] of [
      [0.14, -0.49],
      [0.14, 0.25],
      [0.68, 0.49],
      [-0.68, 0.49],
      [-0.14, 0.25],
    ])
      c.lineTo(a * x, b * h);
    c.fill();
  });
  for (const side of [-1, 1])
    for (const [mark, offset] of [
      [4, 3.1],
      [8, 5.9],
      [16, 8.62],
    ])
      print(lens, 27.12, 7.06, (side * offset) / 27.12, 2.66, 1.94, digits(mark));

  const distance = (angle, label, width = 4.8) =>
    print(lens, 27.48, 11.71, rad(angle), width, 2.12, label, { slope: 0.208 });
  for (const [angle, mark] of [
    [-145, 0.5],
    [-114, 0.6],
    [-94, 0.7],
    [-78, 0.8],
    [-56, 1],
    [-35, 1.5],
    [-26, 2],
    [-18, 3],
    [-10, 5],
  ])
    distance(angle, digits(mark));
  distance(
    0,
    (c, w, h) => {
      c.scale(w, h);
      c.strokeStyle = c.fillStyle;
      c.lineWidth = 0.105;
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const t = (PI * i) / 30;
        c.lineTo(0.38 * Math.sin(t), 0.326 * Math.sin(2 * t));
      }
      c.stroke();
    },
    3.67
  );
  distance(8, 'm', 2.33);

  for (const angle of [rad(21), rad(141), rad(261)]) {
    const at = (mat, part, depth) =>
      lens(mat, part.rotateX(0.206).translate(0, depth, 11.78).rotateZ(angle));
    at(black, new CylinderGeometry(0.92, 0.92, 0.2, 24), 27.37);
    at(rim, new CylinderGeometry(0.72, 0.72, 0.15, 24), 27.44);
    at(black, new BoxGeometry(1.17, 0.083, 0.18).rotateY(0.77), 27.51);
  }
  for (const [angle, mark] of [
    [0, 2],
    [21, 2.8],
    [41, 4],
    [57, 5.6],
    [67, 8],
    [75, 11],
    [83, 16],
  ])
    print(lens, 26.12, 25.34, rad(angle), 4.24, 2.02, digits(mark));
  for (const angle of [10.5, 31, 49])
    print(lens, 26.12, 25.34, rad(angle), 0.58, 0.58, (c, w, h) => {
      c.beginPath();
      c.arc(0, 0, w * 0.47, 0, 2 * PI);
      c.fill();
    });

  // Recessed name ring, filter threads, stepped glare traps and amber-violet glass.
  const z = spec.length,
    thread = spec.filter / 2,
    seat = z - 2.77,
    optic = 12.62;
  turn(barrel, [
    [31.44, 21.83],
    [31.52, 22.01],
    [z - 0.24, 22.01],
    [z, 21.83],
    [z, thread + 0.1],
    [z - 0.15, thread],
    [seat, thread],
    [seat, 15.88],
  ]);
  lens(red, new SphereGeometry(0.77, 20, 12).scale(1, 0.38, 1).translate(0, 22.01, 33.02));
  for (let i = 0; i < 4; i++) {
    const t = z - 0.31 - i * 0.59;
    turn(black, [
      [t, thread + 0.05],
      [t - 0.21, thread - 0.26],
      [t - 0.46, thread + 0.05],
    ]);
  }
  for (const [text, angle, width] of [
    ['DJ-OPTICAL', 43, 19.5],
    ['50/2  Ø43', -43, 18],
    ['TTArtisan', -138, 18],
    ['F5020-B-Z', 137, 18.1],
  ])
    print(lens, 18.84, seat + 0.06, rad(angle), width, 2.42, text, {
      front: true,
      tracking: 0.24,
      font: '600',
    });

  const traps = [[seat, 15.96]];
  for (let i = 0; i < 7; i++) {
    const edge = seat - i * 0.4,
      radius = 15.94 - i * 0.46;
    traps.push([edge - 0.27, radius], [edge - 0.4, radius - 0.46]);
  }
  traps.push([seat - 2.82, optic - 0.19], [seat - 3.07, optic - 0.19]);
  turn(black, traps);
  const cap = [];
  for (let i = 20; i >= 0; i--) {
    const t = i / 20;
    cap.push([seat - 3.02 + 2.71 * (1 - t * t), optic * t]);
  }
  turn(coatedGlass(optic, 0xb68493, 0.92), cap);
  lens.finish();
  Object.assign(lens.group.userData, { length: z, focal: spec.stops[0], bottom: -r });
  return lens.group;
}
