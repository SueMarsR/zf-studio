import { PI, rad } from './primitives.js';
import { nikkor } from './nikkor.js';

export function create24_120(spec) {
  const {
    base,
    zoom,
    sleeve,
    front,
    body,
    tube,
    dark,
    mount,
    control,
    pushButton,
    badge,
    print,
    turn,
    band,
    rib,
    dot,
    zoomScale,
    frontElement,
    finish,
  } = nikkor(spec, { travel: spec.extension });
  mount({ innerEnd: 105.8, code: '24-120/4 S', label: 'NIKKOR Z 24-120mm 1:4 S' });
  control(21.7, 29.35, 36.35);
  band(base, body, 29.4, 47.6, 36.03);
  pushButton(38.65, 36.03, rad(-58));
  badge(38.65, 36.03, rad(-86));
  print(base, 36.1, 45.32, 0, 0.95, 3.1, (ctx, w, h) =>
    ctx.fillRect(-w * 0.44, -h * 0.47, w * 0.88, h * 0.94)
  );
  turn(zoom, tube, [
    [47.65, 35.7],
    [47.78, 37.31],
    [48.13, 37.68],
    [53.55, 39.4],
    [54.2, 39.45],
    [54.2, 38.4],
  ]);
  zoomScale(50.74, 38.51, 0.317, [0, 10, 21, 40, 56, 65, 80], { mark: true });
  band(zoom, dark, 53.93, 83, 38.87);
  rib(zoom, 54, 82.55, 39.61, 124, 0.65);
  turn(zoom, tube, [
    [82.4, 38.9],
    [82.65, 39.55],
    [83.63, 39.55],
    [84.06, 39.1],
    [84.1, 38.62],
  ]);
  turn(base, body, [
    [84.13, 38.55],
    [84.44, 38.96],
    [90.52, 40.33],
    [91.62, 40.33],
    [91.88, 40.06],
  ]);
  band(base, tube, 91.8, 104.8, 39.93);
  rib(base, 92.08, 103.48, 40.63, 171, 0.54);
  turn(base, body, [
    [103.48, 40],
    [103.64, 40.35],
    [105.59, 40.35],
    [106, 39.9],
    [106.02, 38.33],
  ]);
  // Two telescoping barrels, with 55 mm total travel at 120 mm.
  turn(sleeve, body, [
    [73, 38.78],
    [103.56, 38.78],
    [103.72, 38.48],
  ]);
  turn(sleeve, tube, [
    [103.63, 38.41],
    [103.76, 38.79],
    [105.12, 38.79],
    [105.43, 38.52],
    [105.43, 36.43],
  ]);
  turn(front, tube, [
    [73, 36.64],
    [105.63, 36.64],
    [106.57, 39.24],
    [106.74, 39.15],
  ]);
  turn(front, body, [
    [106.62, 39.1],
    [106.94, 39.67],
    [110.84, 41.99],
    [113.26, 41.99],
    [113.6, 41.64],
    [113.6, 40.33],
  ]);
  dot(front, 112.53, 41.99, 0.49);

  frontElement({
    radius: 40.49,
    optic: 26.1,
    lipDepth: 4.68,
    outer: 31.38,
    seatDepth: 2.81,
    threads: 3,
    tint: 0x75b8b1,
    pupil: 0.295,
    engrave(seat) {
      print(front, 34.31, seat + 0.09, 0, 57.2, 4.1, 'Z 24-120mm 1:4 S  ø77', {
        front: true,
        tracking: 0.35,
      });
      print(front, 34.31, seat + 0.09, PI, 28, 4.2, 'NIKKOR', {
        front: true,
        tracking: 0.74,
        flip: true,
      });
    },
  });
  return finish();
}
