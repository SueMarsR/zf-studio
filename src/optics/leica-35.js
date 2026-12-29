import { ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, rad, revolve, satin } from './primitives.js';

// Summicron-M 35 ASPH. (11673 / 11674), at infinity with the hood replaced
// by the flat thread protector. The flange excludes the projecting rear cell.
export function createLeica35(spec) {
  const silver = spec.finish === 'silver';
  const r = spec.diameter / 2,
    end = spec.length,
    thread = spec.filter / 2;
  const add = assembly(spec.name);
  const turn = (material, ...args) => add(material, revolve(...args));
  const shell = satin(spec.color, silver ? 0.87 : 0.58, silver ? 0.275 : 0.34);
  const edge = satin(silver ? 0x838485 : 0x202025, 0.71, 0.29);
  const black = satin(0x17181b, 0.5, 0.4);
  const dark = satin(0x09090b, 0.22, 0.56);
  const steel = satin(0xb3b5b6, 0.91, 0.24);
  const grip = satin(0x18191c, 0.18, 0.46);

  // The widest ring is fixed. Two short satin shoulders flank the depth scale.
  turn(steel, [
    [0, 0],
    [0, 25.38],
    [0.11, 25.56],
    [0.89, 25.56],
    [1, 25.36],
  ]);
  turn(dark, [
    [0.91, 25.1],
    [1, 25.42],
    [12.6, 25.42],
    [13, 25.28],
    [19.6, 24.49],
    [27.8, 24.49],
    [28, 20],
  ]);
  turn(shell, [
    [0.98, 25.3],
    [1.06, 25.86],
    [1.97, 25.86],
    [2.12, 25.77],
    [2.12, r - 0.33],
    [2.34, r],
    [12.08, r],
    [12.37, r - 0.47],
    [12.37, 25.16],
  ]);
  for (const start of [74, -118]) {
    turn(
      edge,
      [
        [2.38, r - 0.2],
        [2.47, r - 0.04, 0.16],
        [12, r - 0.04, 0.16],
        [12.1, r - 0.2],
      ],
      26,
      rad(start),
      rad(42)
    );
  }
  const dot = (mat, radius, z, a, size) =>
    add(mat, new SphereGeometry(size, 24, 14).scale(1, 0.53, 1).translate(0, radius, z).rotateZ(rad(a)));
  dot(dark, r - 0.34, 8.13, 63, 2.03);
  dot(satin(0xd21b21, 0.25, 0.19), r, 8.13, 63, 1.78);

  // Smooth distance ring. The fluted finger saddle stays black on both finishes.
  const focus = r - 0.51;
  turn(shell, [
    [12.68, 25.22],
    [12.74, focus - 0.21],
    [12.96, focus],
    [20.56, focus],
    [20.78, focus - 0.18],
    [20.8, 24.6],
    [22.41, 24.69],
  ]);
  const tab = new Shape();
  tab.moveTo(-8.22, 23.14);
  tab.lineTo(-8.15, 30.79);
  tab.quadraticCurveTo(-8.01, 34.09, -5.92, 32.18);
  tab.quadraticCurveTo(0, 27.48, 5.92, 32.18);
  tab.quadraticCurveTo(8.01, 34.09, 8.15, 30.79);
  tab.lineTo(8.22, 23.14);
  tab.closePath();
  const finger = new ExtrudeGeometry(tab, {
    curveSegments: 18,
    depth: 6.63,
    bevelThickness: 0.57,
    bevelSize: 0.57,
    bevelSegments: 4,
  });
  const p = finger.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const rise = Math.max(0, p.getY(i) - 25.33);
    p.setZ(i, p.getZ(i) * (1 - 0.045 * rise));
  }
  finger.computeVertexNormals();
  const tabAngle = rad(124);
  add(grip, finger.translate(0, 0, 13.31).rotateZ(tabAngle));
  turn(
    grip,
    [
      [12.79, 25.55],
      [13.17, 26.15, 0.45],
      [20.14, 26.15, 0.45],
      [20.67, 25.59],
    ],
    19,
    rad(84),
    rad(38)
  );

  // Half-stop ring with separated knurled banks and a plain scale sector.
  const aperture = r - 0.58;
  turn(shell, [
    [22.34, 24.5],
    [22.43, aperture - 0.48],
    [22.67, aperture],
    [27.9, aperture],
    [28.09, aperture - 0.29],
    [28.19, 22.5],
  ]);
  for (const start of [-90, 106]) {
    turn(
      edge,
      [
        [22.39, aperture - 0.39],
        [22.61, aperture - 0.1, 0.37],
        [27.87, aperture - 0.1, 0.37],
        [28.07, aperture - 0.35],
      ],
      28,
      rad(start),
      rad(79)
    );
  }
  const lip = thread + 3.44;
  turn(shell, [
    [28.05, lip - 0.51],
    [28.18, lip],
    [31.84, lip],
    [31.97, lip - 0.23],
    [32.16, lip - 0.24],
    [32.25, lip],
    [end - 0.21, lip],
    [end, lip - 0.24],
    [end, thread + 0.28],
    [end - 0.19, thread],
    [end - 3.29, thread],
  ]);
  dot(silver ? dark : satin(0xfffff4, 0.14, 0.44), lip, 29.6, 0, 0.54);

  // Recessed E39 thread, black face ring and the slightly concave first surface.
  const seat = end - 3.27;
  const cuts = [[end - 0.21, thread + 0.02]];
  for (let i = 0; i < 6; i++) {
    const z = end - 0.23 - 0.5 * i;
    cuts.push([z - 0.23, thread - 0.18], [z - 0.44, thread]);
  }
  turn(edge, cuts);
  turn(black, [
    [seat + 0.14, thread + 0.02],
    [seat, thread - 0.14],
    [seat, 15.53],
    [seat - 0.13, 15.33],
    [seat - 0.76, 15.16],
  ]);
  const optic = 12.58;
  const grooves = [[seat - 0.34, 15.38]];
  for (let i = 0; i < 7; i++) {
    const z = seat - 0.47 - i * 0.23,
      radius = 15.37 - i * 0.37;
    grooves.push([z, radius - 0.3], [z - 0.2, radius - 0.37]);
  }
  const glassZ = seat - 2.28;
  grooves.push([glassZ, optic - 0.07]);
  turn(dark, grooves);
  const dome = Array.from({ length: 23 }, (_, i) => {
    const t = 1 - i / 22;
    return [glassZ - 1.26 * (1 - t * t), optic * t];
  });
  turn(coatedGlass(optic, 0xa78cc5, spec.stops[0] / (2 * spec.aperture * optic)), dome);

  if (typeof document !== 'undefined') {
    const print = engravings();
    const ink = silver ? '#141418' : '#f5f4ef';
    const accent = silver ? '#a02619' : '#ffbd39';
    const mark = (radius, z, angle, w, h, label, fill = ink) =>
      print(add, radius + 0.067, z, rad(angle), w, h, label, { fill, font: '500' });
    // The centre index flares at its base. Lines fan out on both sides to
    // preserve the full set of closely spaced depth-of-field markings.
    mark(r, 9.33, 0, 46, 4.85, (ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.86;
      for (const s of [-1, 1]) {
        for (const [inner, outer] of [
          [1.6, 1.6],
          [2.33, 4.51],
          [3.34, 3.34],
          [4.65, 8.5],
          [6.66, 12.38],
          [9.15, 16.84],
          [13.24, 20.67],
        ]) {
          ctx.beginPath();
          ctx.moveTo(s * inner * 10, -24);
          ctx.lineTo(s * inner * 10, -4);
          if (inner !== 3.34) ctx.lineTo(s * outer * 10, 23);
          ctx.stroke();
        }
      }
      ctx.fillRect(-1.7, -24, 3.4, 47);
      ctx.beginPath();
      ctx.arc(0, 23, 8, Math.PI, 2 * Math.PI);
      ctx.fill();
    });
    mark(r, 5.03, 0, 2.36, 3.22, '2');
    for (const sign of [-1, 1]) {
      for (const [a, stop] of [
        [10.91, '2.8'],
        [21.92, '5.6'],
        [31.01, '8'],
        [38.35, '11'],
        [46.53, '16'],
      ])
        mark(r, 5.03, sign * a, 4.38, 3.15, stop);
    }
    mark(r, 5.82, -61.6, 5.94, 5.54, '35', accent);
    for (const [z, unit, color, labels] of [
      [
        15.03,
        'm',
        ink,
        [
          [-6.4, '10'],
          [-13.45, '5'],
          [-22.2, '3'],
          [-34.74, '2'],
          [-47.4, '1.5'],
          [-58.78, '1.2'],
          [-71.2, '1'],
          [-82, '0.9'],
          [-94, '0.8'],
          [-108, '0.7'],
        ],
      ],
      [
        18.33,
        'feet',
        accent,
        [
          [-7.35, '30'],
          [-18.15, '12'],
          [-28.07, '8'],
          [-37.65, '6'],
          [-46.4, '5'],
          [-58.2, '4'],
          [-67.5, '3.5'],
          [-78, '3'],
          [-97.2, '2.5'],
          [-108, '2.3'],
        ],
      ],
    ]) {
      mark(focus, z, 0, 3.01, 3.86, '∞', color);
      mark(focus, z, unit === 'm' ? 15 : 19, 6.46, 3.28, unit, color);
      for (const [angle, value] of labels) mark(focus, z, angle, 3.55, 3.25, value, color);
    }
    for (const [i, stop] of ['2', '2.8', '4', '5.6', '8', '11', '16'].entries())
      mark(aperture, 25.53, i * 16.95, 4.35, 3.34, stop);
    for (const [angle, width, label] of [
      [0, 12.4, 'LEICA'],
      [-83, 37.28, 'SUMMICRON-M'],
      [162, 29.4, '1:2/35 ASPH.'],
      [74, 8.58, 'E39'],
    ])
      print(add, 17.47, seat + 0.05, rad(angle), width, 2.95, label, {
        front: true,
        tracking: 0.26,
        font: '600',
        fill: '#f1efe8',
      });
  }
  add.finish();
  Object.assign(add.group.userData, { focal: spec.stops[0], length: end, bottom: -r });
  return add.group;
}
