import { PI, rad } from './primitives.js';
import { nikkor } from './nikkor.js';

// NIKKOR Z 85mm f/1.8 S, HB-91 removed. Internal focusing leaves the
// length and the front glass fixed at all subject distances.
export function create85(spec) {
  const { base, body, tube, dark, edge, mount, badge, print, turn, band, dot, frontElement, finish } =
    nikkor(spec);
  const radius = spec.diameter / 2;
  mount({ innerEnd: 93.8, code: '85/1.8 S', label: 'NIKKOR Z 85mm 1:1.8 S' });
  badge(12.5, 35.15, rad(-98));
  print(base, 35.23, 8.35, PI, 25, 2.55, '∞–0.8m/2.62ft', { fill: '#a1a1a2' });

  // The fixed shoulder flares very gradually into one wide metal control ring.
  turn(base, body, [
    [21.54, 34.8],
    [21.82, 35.18],
    [26.03, 35.18],
    [26.54, 35.26],
    [31.06, 36.91],
    [31.46, 37.02],
    [31.87, 37.02],
    [32.05, 36.74],
  ]);
  const rear = 32.32;
  const front = rear + 47;
  band(base, dark, rear - 0.48, front + 0.6, radius - 0.87);
  turn(
    base,
    tube,
    [
      [rear, radius - 0.94],
      [rear + 0.14, radius - 0.56],
      [rear + 0.42, radius - 0.48, 0.2],
      [rear + 0.64, radius - 0.48, 0.48],
      [front - 0.64, radius - 0.48, 0.48],
      [front - 0.42, radius - 0.48, 0.2],
      [front - 0.14, radius - 0.56],
      [front, radius - 0.94],
    ],
    240
  );

  // The smooth nose has a shallow waist before the hood bayonet.
  turn(base, body, [
    [front + 0.25, 36.44],
    [front + 0.49, 36.99],
    [86.35, 36.99],
    [86.76, 37.02],
    [91.38, 37.23],
    [92.5, 37.23],
    [92.79, 37.12],
    [93.48, 36.42],
    [93.61, 36.08],
    [93.61, 35.25],
  ]);
  band(base, edge, 93.6, 93.94, 35.83, 0.08);
  dot(base, 91.35, 37.23, 0.56);

  // A 53 mm front element leaves a narrow engraved annulus inside the
  // 67 mm filter thread. Compute the pupil from focal length and f-number.
  const optic = 26.5;
  frontElement({
    radius: 35.78,
    optic,
    lipDepth: 5.11,
    outer: 28.87,
    seatDepth: 4.22,
    threads: 5,
    steps: 4,
    sag: 2.85,
    tint: 0x8f90c8,
    pupil: spec.stops[0] / (2 * spec.aperture * optic),
    engrave(seat) {
      print(base, 31.18, seat + 0.08, 0, 45.6, 3.38, 'Z 85mm 1:1.8 S  ø67', {
        front: true,
        tracking: 0.38,
      });
      print(base, 31.18, seat + 0.08, PI, 25, 3.6, 'NIKKOR', {
        front: true,
        tracking: 0.71,
        flip: true,
      });
    },
  });
  return finish();
}
