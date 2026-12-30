import { PI, rad } from './primitives.js';
import { nikkor } from './nikkor.js';

// NIKKOR Z 20mm f/1.8 S, HB-95 hood removed. LensTip measures a 48 mm
// metal control ring and a 52 mm front element. Both barrels are fixed.
export function create20(spec) {
  const { base, body, tube, dark, edge, mount, badge, print, turn, band, dot, frontElement, finish } =
    nikkor(spec);
  mount({ innerEnd: 96, code: '20/1.8 S', label: 'NIKKOR Z 20mm 1:1.8 S' });
  badge(12.5, 35.15, rad(-98));
  print(base, 35.23, 8.4, PI, 24, 2.6, '∞–0.2m/0.66ft', { fill: '#a1a1a2' });
  print(base, 35.23, 12.14, rad(143), 14.08, 2.38, 'MADE IN CHINA', {
    sideways: true,
    fill: '#9a9a9b',
  });

  // The rear shoulder rises gradually to the control ring.
  turn(base, body, [
    [21.49, 34.68],
    [21.86, 35.23],
    [29.81, 35.23],
    [30.54, 35.33],
    [31.08, 35.56],
    [36.78, 38.35],
    [37.28, 38.49],
    [38.55, 38.49],
    [38.85, 38.05],
  ]);
  band(base, dark, 38.62, 87.54, 38.09);
  turn(
    base,
    tube,
    [
      [39, 38.04],
      [39.21, 38.36, 0.12],
      [39.46, 38.36, 0.41],
      [86.54, 38.36, 0.41],
      [86.79, 38.36, 0.12],
      [87, 38.04],
    ],
    242
  );

  // The last fixed section flares out for the larger 77 mm filter mount.
  const radius = spec.diameter / 2;
  turn(base, body, [
    [87.21, 37.84],
    [87.52, 38.52],
    [92.82, 38.52],
    [93.36, 38.65],
    [99.04, radius - 0.25],
    [99.4, radius - 0.04],
    [99.85, radius],
    [103.72, radius],
    [104.02, radius - 0.22],
    [104.12, radius - 1.65],
    [104.22, radius - 1.8],
  ]);
  dot(base, 101.64, radius + 0.03, 0.58);
  band(base, edge, 104.08, 104.36, radius - 1.03, 0.09);
  const optic = 26;
  frontElement({
    radius: radius - 1.1,
    optic,
    lipDepth: 4.28,
    outer: 31.59,
    seatDepth: 3.96,
    threads: 4,
    steps: 6,
    sag: 3.06,
    tint: 0x7486c8,
    pupil: spec.stops[0] / (2 * spec.aperture * optic),
    engrave(seat) {
      print(base, 35.04, seat + 0.09, 0, 51, 4.14, 'Z 20mm 1:1.8 S  ø77', {
        front: true,
        tracking: 0.42,
      });
      print(base, 35.04, seat + 0.09, PI, 27.6, 4.28, 'NIKKOR', {
        front: true,
        tracking: 0.79,
        flip: true,
      });
    },
  });
  return finish();
}
