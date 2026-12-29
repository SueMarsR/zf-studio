import { ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, rad, revolve, satin } from './primitives.js';

// Silver Type II, at infinity, without its optional screw-in hood. The 51 mm
// barrel diameter leaves out the short finger lever, as in the product manual.
export function createSkopar28(spec) {
  const { length, diameter } = spec;
  const base = assembly(spec.name);
  const turn = (material, ...args) => base(material, revolve(...args));
  const chrome = satin(0xb7b7b9, 0.9, 0.22);
  const silver = satin(spec.color ?? 0xa1a2a4, 0.74, 0.33);
  const rim = satin(0x949596, 0.79, 0.31);
  const shadow = satin(0x0b0b0d, 0.34, 0.53);
  const black = satin(0x18191a, 0.59, 0.31);
  const r = diameter / 2;
  turn(shadow, [
    [0, 0],
    [0, 24.34],
    [6.38, 24.34],
    [6.55, 23.84],
    [16.5, 23.84],
    [17.1, 23.12],
    [20.2, 23.12],
    [20.3, 21.1],
  ]);
  turn(chrome, [
    [0, 23],
    [0, 25.14],
    [0.13, 25.39],
    [1.45, 25.39],
    [1.58, 25.21],
    [1.58, 24.52],
  ]);
  turn(silver, [
    [1.6, 24.85],
    [1.74, r],
    [7.2, r],
    [7.36, r - 0.16],
    [7.36, 24.27],
  ]);
  turn(silver, [
    [7.52, 24.2],
    [7.62, 24.39],
    [16.56, 24.39],
    [16.78, 24.17],
    [16.78, 23.36],
  ]);
  turn(rim, [
    [16.8, 23.3],
    [17.01, 23.42],
    [19.66, 23.42],
    [19.83, 23.23],
    [19.83, 23.17],
    [19.83, 21.64],
    [19.83, 21.4],
  ]);
  turn(silver, [
    [19.84, 21.47],
    [19.98, 21.8],
    [length - 0.24, 21.8],
    [length - 0.13, 21.73],
    [length, 21.58],
    [length, 21.44],
    [length, 19.99],
    [length, 19.84],
    [length - 0.18, 19.5],
    [19.64, 19.5],
    [19.58, 18.97],
  ]);

  // Two small grip banks on the aperture ring leave the rest of the lip smooth.
  for (const a of [rad(-78), rad(102)]) {
    turn(
      silver,
      [
        [20.14, 21.6],
        [20.25, 23.69],
        [20.39, 23.68, 0.44],
        [22.58, 23.68, 0.44],
        [22.76, 23.56],
        [22.76, 21.64],
      ],
      34,
      a,
      rad(72)
    );
  }
  for (const a of [rad(67), rad(-113)]) {
    turn(
      rim,
      [
        [1.83, 25.3],
        [2.06, 25.34, 0.16],
        [7.02, 25.34, 0.16],
        [7.15, 25.26],
      ],
      40,
      a,
      rad(46)
    );
  }
  const dot = (mat, angle, z, radius, size) =>
    base(mat, new SphereGeometry(size, 24, 12).scale(1, 0.55, 1).translate(0, radius, z).rotateZ(angle));
  dot(satin(0xd51e20, 0.23, 0.28), rad(57), 4.45, r, 1.11);
  dot(shadow, 0, 5.93, r, 0.53);
  dot(shadow, 0, 21.31, 21.79, 0.57);

  // The focusing lever has a shallow concave saddle and rolled outer edges.
  const lever = new Shape();
  lever.moveTo(-8.1, 22.75);
  lever.lineTo(-7.6, 29.05);
  lever.quadraticCurveTo(-7.15, 32.39, -4.51, 31);
  lever.quadraticCurveTo(0, 28.39, 4.51, 31);
  lever.quadraticCurveTo(7.15, 32.39, 7.6, 29.05);
  lever.lineTo(8.1, 22.75);
  lever.closePath();
  const mount = rad(107);
  const tab = new ExtrudeGeometry(lever, {
    depth: 5.5,
    bevelThickness: 0.56,
    bevelSize: 0.56,
    bevelSegments: 3,
    curveSegments: 12,
  });
  const coords = tab.getAttribute('position');
  for (let i = 0; i < coords.count; i++) {
    const h = (coords.getY(i) - 23) / 9;
    coords.setZ(i, coords.getZ(i) * (1 - 0.56 * h));
  }
  tab.computeVertexNormals();
  base(silver, tab.translate(0, 0, 8.93).rotateZ(mount));
  for (const x of [-4.88, 4.88]) {
    const screw = revolve([
      [0, 1.1],
      [0.15, 1.1],
      [0.25, 0.88],
      [0.25, 0],
    ]);
    base(rim, screw.rotateX(-0.32).translate(x, 26.76, 13.45).rotateZ(mount));
  }

  // The silver front thread surrounds a recessed black nameplate and baffles.
  for (let i = 0; i < 6; i++) {
    const z = length - 0.28 - 0.55 * i;
    turn(rim, [
      [z, 19.52],
      [z - 0.21, 19.25],
      [z - 0.44, 19.52],
    ]);
  }
  const seat = 19.8;
  turn(black, [
    [19.5, 19.54],
    [seat, 19.26],
    [seat, 14.2],
    [seat - 0.18, 13.96],
    [17.2, 9.08],
  ]);
  for (let i = 0; i < 7; i++) {
    const radius = 14 - i * 0.72,
      z = seat - 0.14 - i * 0.28;
    turn(i % 2 === 0 ? shadow : black, [
      [z - 0.36, radius],
      [z, radius],
      [z, radius - 0.59],
      [z - 0.14, radius - 0.73],
      [z - 0.43, radius - 0.73],
    ]);
  }
  const optic = 9.05;
  turn(shadow, [
    [17.7, 9.1],
    [17.66, 8.94],
    [16.82, 8.94],
    [16.75, 8.72],
  ]);
  const glass = coatedGlass(optic, 0x78a6c5, 5 / optic);
  const dome = [];
  for (let i = 22; i >= 0; i--) dome.push([16.8 + 1.56 * (1 - (i / 22) ** 2), (optic * i) / 22]);
  turn(glass, dome);

  if (typeof document !== 'undefined') {
    const print = engravings();
    const ink = '#171719',
      red = '#991b18';
    const mark = (radius, z, angle, w, h, label, fill = ink) =>
      print(base, radius + 0.062, z, rad(angle), w, h, label, { fill, font: '600' });
    // Symmetric depth-of-field marks on the fixed collar.
    for (const direction of [1, -1]) {
      for (const [i, ap] of ['4', '8', '11', '16', '22'].entries()) {
        const a = direction * [6.3, 12.5, 17.15, 24.5, 34.75][i];
        mark(r, 3.25, a, 2.92, 2.48, ap);
        mark(r, 5.92, a, 0.2, 2.61, (c, w, h) => c.fillRect(-w / 2, -h / 2, w, h));
      }
      for (const a of [4.3, 8.75])
        mark(r, 6.4, direction * a, 0.17, 1.58, (c, w, h) => c.fillRect(-w / 2, -h / 2, w, h));
    }
    // Red feet, black metres, index at infinity.
    for (const [a, label] of [
      [-117, '0.5'],
      [-97, '0.6'],
      [-83, '0.7'],
      [-73, '0.8'],
      [-64, '0.9'],
      [-56, '1'],
      [-46, '1.2'],
      [-37, '1.5'],
      [-27, '2'],
      [-17, '3'],
      [-10, '5'],
      [0, '∞'],
      [13, 'm'],
    ]) {
      mark(24.39, 10.1, a, 3.84, label === '∞' ? 4.75 : 2.9, label);
    }
    for (const [a, label] of [
      [-113, '1.7'],
      [-94, '2'],
      [-73, '2.5'],
      [-61, '3'],
      [-45, '4'],
      [-36, '5'],
      [-25, '7'],
      [-17, '10'],
      [13, 'ft'],
    ])
      mark(24.39, 12.72, a, 3.47, 2.76, label, red);
    mark(24.39, 10.9, 36, 6.42, 4.54, '28');
    for (const [i, label] of ['2.8', '4', '5.6', '8', '11', '16', '22'].entries())
      mark(23.42, 18.39, i * 13.55, 4.01, 2.61, label);
    for (const [angle, label, width] of [
      [0, 'VOIGTLÄNDER', 26.5],
      [-119, 'COLOR-SKOPAR', 28.8],
      [119, '28mm F2.8', 23.8],
    ])
      print(base, 16.64, seat + 0.05, rad(angle), width, 3.22, label, {
        front: true,
        font: '500',
        tracking: 0.31,
      });
  }
  base.finish();
  base.group.userData = { focal: spec.stops[0], length, bottom: -r };
  return base.group;
}
