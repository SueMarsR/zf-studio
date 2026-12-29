// COLOR-SKOPAR 21/3.5 Type II VM at infinity. Both finishes use the same
// stepped barrel and finger saddle. The optional LH-11 hood is off.
import { ExtrudeGeometry, Shape, SphereGeometry } from 'three';
import { assembly, coatedGlass, engravings, rad, revolve, satin } from './primitives.js';

export function createMWide(spec) {
  const body = assembly(spec.name);
  const turn = (material, ...args) => body(material, revolve(...args));
  const silver = spec.finish === 'silver';
  const shell = satin(spec.color, silver ? 0.87 : 0.48, silver ? 0.29 : 0.235);
  const edges = silver ? satin(0xa7a8a8, 0.86, 0.23) : satin(0x222224, 0.62, 0.225);
  const steel = satin(0xacabad, 0.86, 0.24);
  const recess = satin(0x0c0c0e, 0.34, 0.47);
  const plate = satin(0x19191b, 0.51, 0.35);
  const enamel = satin(silver ? 0x111113 : 0xf8f6f0, 0.15, 0.41);
  const r = spec.diameter / 2;
  const filter = spec.filter / 2;
  const end = spec.length;
  const mark = (mat, angle, z, radius, size) =>
    body(
      mat,
      new SphereGeometry(size, 20, 10).scale(1, 0.48, 1).translate(0, radius, z).rotateZ(rad(angle))
    );

  // The bright mounting flange remains exposed on the black paint version.
  turn(steel, [
    [0, 0],
    [0, 25.1],
    [0.16, 25.38],
    [1.4, 25.38],
    [1.57, 25.24],
    [1.57, 23.5],
  ]);
  turn(recess, [
    [1.46, 24.26],
    [16.95, 24.26],
    [17.4, 22.86],
    [24.48, 22.86],
    [24.5, 19],
  ]);
  turn(shell, [
    [1.57, 24.2],
    [1.57, r - 0.38],
    [1.83, r - 0.18],
    [7.72, r - 0.18],
    [7.94, r - 0.4],
    [7.94, 24.12],
  ]);
  for (const a of [68, -112]) {
    turn(
      edges,
      [
        [2.04, 25.76],
        [2.2, 25.79, 0.21],
        [7.42, 25.79, 0.21],
        [7.59, 25.74],
      ],
      36,
      rad(a),
      rad(44)
    );
  }
  mark(satin(0xc81715, 0.2, 0.25), 55, 4.66, r - 0.18, 1.16);
  mark(enamel, 0, 6.39, r - 0.18, 0.55);

  // Rotating distance scale and a scalloped tab secured by two inset screws.
  turn(shell, [
    [8.14, 24.15],
    [8.14, 24.84],
    [8.33, 25.04],
    [16.82, 25.04],
    [17.06, 24.78],
    [17.06, 23.2],
  ]);
  const saddle = new Shape();
  saddle.moveTo(-8.3, 22.9);
  saddle.lineTo(-7.91, 29.14);
  saddle.bezierCurveTo(-7.7, 31.82, -6.84, 32.92, -4.97, 31.85);
  saddle.quadraticCurveTo(0, 28.78, 4.97, 31.85);
  saddle.bezierCurveTo(6.84, 32.92, 7.7, 31.82, 7.91, 29.14);
  saddle.lineTo(8.3, 22.9);
  saddle.closePath();
  const lever = new ExtrudeGeometry(saddle, {
    depth: 5.5,
    bevelThickness: 0.53,
    bevelSize: 0.51,
    bevelSegments: 3,
    curveSegments: 10,
  });
  const vertices = lever.getAttribute('position');
  const angle = rad(109);
  for (let i = 0; i < vertices.count; i++) {
    const t = vertices.getY(i) - 23;
    vertices.setZ(i, vertices.getZ(i) * (1 - 0.051 * t));
  }
  lever.computeVertexNormals();
  body(shell, lever.translate(0, 0, 9.7).rotateZ(angle));
  for (const x of [-4.8, 4.8]) {
    const screw = (material, profile) =>
      body(material, revolve(profile).rotateX(-0.274).translate(x, 27.26, 14.48).rotateZ(angle));
    screw(recess, [
      [0, 1.29],
      [0.2, 1.29],
      [0.21, 1.05],
      [0.21, 0],
    ]);
    screw(edges, [
      [0.2, 1.08],
      [0.31, 1.06],
      [0.39, 0.82],
      [0.39, 0],
    ]);
  }

  // Narrow aperture scale, opposing raised grip sectors, and the smooth
  // stationary filter collar with the three lugs for the bayonet hood.
  const a = 23.85;
  turn(shell, [
    [17.28, 22.7],
    [17.28, a - 0.2],
    [17.46, a],
    [20.86, a],
    [21.07, 23.6],
    [21.07, 23.07],
    [24.32, 23.07],
    [24.51, 22.79],
    [24.51, 21.35],
  ]);
  for (const start of [-65, 115]) {
    turn(
      edges,
      [
        [20.96, 22.97],
        [21.18, 23.82],
        [21.39, 24.09, 0.43],
        [24.04, 24.09, 0.43],
        [24.27, 23.82],
        [24.34, 22.94],
      ],
      44,
      rad(start),
      rad(84)
    );
  }
  turn(recess, [
    [24.2, 21.65],
    [25.22, 21.65],
  ]);
  turn(shell, [
    [24.69, 21.48],
    [24.69, 22.65],
    [24.85, 22.84],
    [26.56, 22.84],
    [26.74, 22.62],
    [26.74, 21.44],
    [end - 0.25, 21.44],
    [end - 0.11, 21.37],
    [end, 21.2],
    [end, filter + 0.29],
    [end - 0.2, filter],
  ]);
  mark(enamel, 0, 25.68, 22.84, 0.58);
  for (const start of [-28, 92, 212]) {
    turn(
      edges,
      [
        [27.94, 21.38],
        [28.04, 22.19],
        [28.93, 22.19],
        [29.1, 21.98],
        [29.1, 21.35],
      ],
      0,
      rad(start),
      rad(52)
    );
  }

  const seat = end - 3.66;
  const thread = [[end - 0.2, filter]];
  for (let i = 0; i < 6; i++)
    thread.push([end - 0.43 - i * 0.54, filter - 0.23], [end - 0.66 - i * 0.54, filter]);
  thread.push([seat, filter]);
  turn(edges, thread);
  turn(plate, [
    [seat, filter + 0.07],
    [seat, 14.33],
    [seat - 0.12, 14.16],
  ]);
  const baffles = [[seat - 0.1, 14.18]];
  for (let i = 0; i < 7; i++) {
    const v = seat - 0.15 - i * 0.35,
      radius = 14.16 - i * 0.56;
    baffles.push([v, radius], [v, radius - 0.48], [v - 0.35, radius - 0.56]);
  }
  const glassR = 10.08;
  const edgeZ = seat - 3.25;
  baffles.push([edgeZ, glassR + 0.16], [edgeZ, glassR - 0.08]);
  turn(recess, baffles);
  const front = Array.from({ length: 23 }, (_, i) => {
    const t = 1 - i / 22;
    return [edgeZ + 1.93 * (1 - t * t), glassR * t];
  });
  turn(coatedGlass(glassR, 0x8fadd5, spec.stops[0] / (2 * spec.aperture * glassR)), front);

  if (typeof document !== 'undefined') {
    const print = engravings();
    const ink = silver ? '#161517' : '#f6f3ee';
    const red = silver ? '#a4231f' : '#ef4f43';
    const label = (radius, z, degrees, w, h, glyph, fill = ink) =>
      print(body, radius + 0.065, z, rad(degrees), w, h, glyph, { font: '600', fill });
    for (const sign of [-1, 1]) {
      for (const [i, n] of ['4', '5.6', '8', '11', '16', '22'].entries()) {
        const angle = sign * [9.2, 14.7, 21.5, 29.1, 42.2, 58][i];
        label(r - 0.18, 3.5, angle, i === 1 ? 3.08 : 2.94, 2.64, n);
        label(r - 0.18, 6.47, angle, 0.2, 2.64, (ctx, w, h) => ctx.fillRect(-w / 2, -h / 2, w, h));
      }
    }
    for (const [angle, n] of [
      [-119, '0.5'],
      [-98, '0.6'],
      [-83, '0.7'],
      [-72, '0.8'],
      [-63, '0.9'],
      [-56, '1'],
      [-45, '1.2'],
      [-36, '1.5'],
      [-26, '2'],
      [-17, '3'],
      [-10, '5'],
      [0, '∞'],
      [13, 'm'],
    ])
      label(25.04, 10.64, angle, 4.05, n === '∞' ? 4.65 : 3.22, n);
    for (const [angle, n] of [
      [-116, '1.7'],
      [-95, '2'],
      [-75, '2.5'],
      [-62, '3'],
      [-45, '4'],
      [-36, '5'],
      [-25, '7'],
      [-17, '10'],
      [13, 'ft'],
    ])
      label(25.04, 13.99, angle, 3.94, 2.91, n, red);
    label(25.04, 12.28, 35, 7.5, 5.25, '21');
    label(25.04, 12.28, 180, 27, 2.63, 'MADE IN JAPAN');
    for (const [i, stop] of ['3.5', '4', '5.6', '8', '11', '16', '22'].entries())
      label(a, 19.16, [0, 10.2, 24.9, 39.6, 54.3, 69, 83.7][i], 4.1, 2.98, stop);
    for (const [angle, width, name] of [
      [0, 29, 'VOIGTLÄNDER'],
      [-118, 30, 'COLOR-SKOPAR'],
      [119, 25, '21mm F3.5'],
    ])
      print(body, 16.75, seat + 0.06, rad(angle), width, 3.42, name, {
        front: true,
        font: '500',
        tracking: 0.37,
      });
  }
  body.finish();
  body.group.userData = { length: end, focal: spec.stops[0], bottom: -r };
  return body.group;
}
