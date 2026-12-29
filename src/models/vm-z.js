import { SphereGeometry } from 'three';
import { assembly, engravings, rad, revolve, satin, TAU } from '../optics/primitives.js';

// The helicoid is shown at its infinity stop. Its optional 5.5 mm close-focus
// travel is separate from the 27.80 − 16.00 mm difference in flange distances.
export function createVMZ(spec) {
  const { length, diameter } = spec;
  const radius = diameter / 2;
  const ring = assembly(spec.name);
  const chrome = satin(0x999a9d, 0.91, 0.22);
  const black = satin(0x15161a, 0.66, 0.29);
  const steel = satin(0xa6a6a4, 0.82, 0.25);
  const bore = satin(0x090a0d, 0.16, 0.57);
  const red = satin(0xdd222b, 0.15, 0.33);

  ring(
    bore,
    revolve([
      [length - 0.4, 21.6],
      [length - 2.0, 21],
      [3, 21],
      [0.12, 23],
      [0, 23.25],
      [0, 33.05],
      [0.7, 33.3],
      [length - 1.1, 32.25],
      [length - 0.8, 22],
    ])
  );
  ring(
    chrome,
    revolve([
      [0, 32.6],
      [0, 33.45],
      [0.25, 33.7],
      [4.61, 33.7],
      [4.84, 33.52],
      [4.84, 32.96],
    ])
  );

  // The original ring alternates broad satin facets with small banks of
  // milled grooves, all cut into a taper toward the front of the adapter.
  ring(
    black,
    revolve([
      [4.9, 33.16],
      [5, 34.25],
      [5.21, radius],
      [5.47, radius],
      [5.62, radius - 0.37],
      [10.42, 33.28],
      [10.52, 33.52],
      [10.74, 33.39],
      [10.88, 32.96],
      [10.88, 30.8],
    ])
  );
  const facet = [
    [5.35, radius - 0.42],
    [5.5, radius - 0.33, 0.31],
    [10.37, 33.21, 0.35],
    [10.52, 33.16],
  ];
  for (let j = 0; j < 12; j++) {
    const a = (j * TAU) / 12 - rad(7.5);
    ring(black, revolve(facet, 7, a, rad(15)));
    ring(
      black,
      revolve(
        [
          [5.35, radius - 0.2],
          [5.53, radius - 0.05],
          [10.39, 33.56],
          [10.52, 33.19],
        ],
        0,
        a + rad(15),
        rad(15)
      )
    );
  }
  ring(
    bore,
    revolve([
      [10.83, 32.1],
      [10.98, 31.65],
      [10.98, 26.1],
    ])
  );
  ring(
    black,
    revolve([
      [10.95, 30.78],
      [11.24, 30.6],
      [11.24, 27.53],
      [11.07, 27.38],
    ])
  );
  ring(
    steel,
    revolve([
      [10.95, 27.16],
      [length - 0.18, 27.16],
      [length, 26.98],
      [length, 22.7],
      [length - 0.22, 22.2],
      [length - 0.7, 21.2],
    ])
  );
  ring(red, new SphereGeometry(0.94, 20, 10).scale(1, 0.23, 1).translate(0, 33.7, 2.5));
  if (typeof document !== 'undefined') {
    const print = engravings();
    print(ring, 33.78, 2.5, rad(-26), 24, 2.44, 'VOIGTLÄNDER', { font: '600', tracking: 0.19 });
    print(ring, 33.78, 2.5, rad(37), 37, 2.43, 'VM-Z Close Focus Adapter', {
      font: '600',
      tracking: 0.07,
    });
  }
  ring.finish();
  ring.group.userData = { length, bottom: -radius };
  return ring.group;
}
