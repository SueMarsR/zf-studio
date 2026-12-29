import { SphereGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assembly, engravings, rad, revolve, satin, TAU } from '../optics/primitives.js';

// SHOTEN LM-NZ M II B/S, helicoid retracted. The 11.8 mm registration
// distance is independent of the additional 9 mm close-focus travel.
// Bevels, outside diameter and tab placement estimated from the product photos.
export function createShoten(spec) {
  const { length, diameter, finish } = spec;
  const r = diameter / 2,
    silver = finish === 'silver';
  const ring = assembly(spec.name);
  const turn = (mat, ...args) => ring(mat, revolve(...args));
  const chrome = satin(0xabaeb2, 0.89, 0.24);
  const satinBase = satin(0x919399, 0.85, 0.32);
  const grip = satin(silver ? 0x8d8e93 : 0x19191b, silver ? 0.79 : 0.56, 0.33);
  const black = satin(0x101115, 0.3, 0.48);
  const red = satin(0xed1520, 0.29, 0.27);

  // Recessed matte throat and bright machined lands at both mounts.
  turn(black, [
    [length, 21.1],
    [length - 0.4, 20.8],
    [1.8, 20.7],
    [0, 22.7],
    [0, r - 1.4],
    [3.8, r - 1.1],
    [4.5, r - 1.35],
    [9.9, r - 2.5],
    [length - 0.65, 30],
    [length - 0.65, 21.1],
  ]);
  turn(chrome, [
    [0, 31],
    [0, r - 0.48],
    [0.27, r - 0.16],
    [0.66, r - 0.16],
    [0.76, r - 0.32],
    [3.88, r - 0.32],
    [4.0, r - 0.12],
    [4.35, r - 0.12],
    [4.51, r - 0.4],
    [4.51, r - 1.25],
  ]);
  turn(satinBase, [
    [0.75, r - 0.28],
    [0.87, r - 0.04],
    [3.8, r - 0.04],
    [3.92, r - 0.3],
  ]);
  for (const deg of [68, 151, 216, 279]) {
    turn(
      satinBase,
      [
        [0.88, r - 0.09],
        [1.02, r - 0.05, 0.34],
        [3.66, r - 0.05, 0.34],
        [3.8, r - 0.09],
      ],
      13,
      rad(deg - 10),
      rad(20)
    );
  }
  // Alternating smooth and milled surfaces on the movable collar.
  turn(grip, [
    [4.56, r - 1.8],
    [4.74, r - 1.55],
    [5.27, r - 1.55],
    [5.94, r - 1.86],
    [6.12, r - 1.76],
    [6.32, r - 1.28],
    [10.01, r - 1.28],
    [10.48, r - 1.95],
    [10.53, r - 2.14],
    [10.53, 30],
  ]);
  for (let i = 0; i < 12; i++) {
    turn(
      grip,
      [
        [6.17, r - 1.74],
        [6.44, r - 1.37, 0.5],
        [9.95, r - 1.37, 0.5],
        [10.34, r - 1.76],
      ],
      8,
      (i * TAU) / 12 + rad(7),
      rad(16)
    );
  }
  turn(black, [
    [10.51, 31.3],
    [10.71, 31.3],
    [10.76, 30.7],
    [10.76, 27],
  ]);
  turn(grip, [
    [10.66, 30.2],
    [10.9, 30.5],
    [11.15, 30.26],
    [11.15, 27.48],
  ]);
  turn(chrome, [
    [10.86, 27.22],
    [length - 0.2, 27.22],
    [length, 27],
    [length, 21.1],
  ]);
  const tab = (a, w, h, z, d, mat) =>
    ring(mat, new RoundedBoxGeometry(w, h, d, 3, 0.5).translate(0, r + h / 2 - 2.1, z).rotateZ(rad(a)));
  tab(-73, 5.6, 4.9, 7.92, 3.6, grip);
  tab(110, 8.25, 4.36, 8.4, 3.2, black);
  tab(110, 7.4, 4.45, 8.4, 2.9, satinBase);
  ring(red, new SphereGeometry(1.02, 24, 12).scale(1, 0.31, 1).translate(0, r, 2.25));
  if (typeof document !== 'undefined') {
    const print = engravings(),
      opts = { font: '600', tracking: 0.21 };
    print(ring, r + 0.035, 2.27, rad(-18), 14, 2.38, 'SHOTEN', opts);
    print(ring, r + 0.035, 2.27, rad(28), 27, 2.29, 'LM-NZ MACRO II', opts);
  }
  ring.finish();
  ring.group.userData = { length, bottom: -r };
  return ring.group;
}
