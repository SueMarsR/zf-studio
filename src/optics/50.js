import { PI, rad } from './primitives.js';
import { nikkor } from './nikkor.js';

export function create50(spec) {
  const { base, body, tube, dark, mount, badge, print, turn, band, dot, frontElement, finish } =
    nikkor(spec);
  mount({ innerEnd: 82, code: '50/1.8 S', label: 'NIKKOR Z 50mm 1:1.8 S' });
  badge(12.5, 35.15, rad(-98));
  print(base, 35.23, 8.4, PI, 24, 2.6, '∞–0.4m/1.32ft', { fill: '#a1a1a2' });

  turn(base, body, [
    [21.55, 34.75],
    [21.91, 35.25],
    [27.25, 35.25],
    [27.9, 35.39],
    [31.84, 37.52],
    [32.75, 37.52],
    [33, 37.18],
  ]);

  // A single 39 mm finely ribbed metal ring, with no separate aperture ring.
  const radius = spec.diameter / 2;
  band(base, dark, 32.86, 72.48, radius - 0.59);
  turn(
    base,
    tube,
    [
      [33.15, radius - 0.72],
      [33.32, radius - 0.42, 0.12],
      [33.62, radius - 0.42, 0.42],
      [71.68, radius - 0.42, 0.42],
      [71.98, radius - 0.42, 0.12],
      [72.15, radius - 0.72],
    ],
    234
  );
  turn(base, body, [
    [72.32, 37.04],
    [72.58, 37.59],
    [79.81, 37.59],
    [80.05, 37.45],
    [81.97, 36.19],
    [82.16, 35.88],
    [82.16, 34.73],
  ]);
  dot(base, 78.49, 37.62, 0.56);

  // Model the fully open entrance pupil inside the 36 mm front element.
  const optic = 18;
  frontElement({
    radius: 35.49,
    optic,
    lipDepth: 4.5,
    outer: 24.18,
    seatDepth: 3.56,
    threads: 4,
    sag: 2.08,
    tint: 0x9886ce,
    pupil: spec.stops[0] / (2 * spec.aperture * optic),
    engrave(seat) {
      print(base, 27.47, seat + 0.09, 0, 46, 3.91, 'Z 50mm 1:1.8 S  ø62', {
        front: true,
        tracking: 0.31,
      });
      print(base, 27.47, seat + 0.09, PI, 26.5, 4.06, 'NIKKOR', {
        front: true,
        tracking: 0.72,
        flip: true,
      });
    },
  });
  return finish();
}
