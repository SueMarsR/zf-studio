import { rad } from './primitives.js';
import { nikkor } from './nikkor.js';

export function create35(spec) {
  const {
    base,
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
    frontElement,
    finish,
  } = nikkor(spec);
  mount({ innerEnd: 141, code: '35/1.2 S', label: 'NIKKOR Z 35mm 1:1.2 S' });
  turn(base, tube, [
    [21.45, 34.9],
    [21.75, 35.26],
    [32.67, 40.94],
    [33.09, 41.11],
    [34.29, 41.11],
    [34.8, 40.82],
  ]);
  control(35, 41.68, 41.53);
  band(base, body, 41.74, 61.56, 41.34, 0.5);
  pushButton(51.7, 41.34, 0, false);
  pushButton(51.7, 41.34, rad(-90));
  badge(51.7, 41.34, rad(-60));
  turn(base, tube, [
    [61.56, 40.92],
    [61.7, 41.11],
    [67.8, 44.33],
    [68.85, 44.4],
    [69.06, 44.01],
  ]);
  band(base, dark, 69, 117.7, 43.93);
  rib(base, 69.1, 117.4, 44.64, 209, 0.59);
  band(base, body, 117.55, 125.86, 44.14, 0.39);
  band(base, tube, 125.96, 127.85, 44.12, 0.24);
  band(base, dark, 127.77, 139.56, 44.29);
  rib(base, 127.8, 133.31, 45, 194, 0.56);
  rib(base, 133.55, 139.15, 45, 194, 0.56);
  band(base, body, 139.3, 146.93, 44.7, 0.34);
  print(base, 44.78, 142.43, 0, 57, 3.42, 'NIKKOR Z 35mm 1:1.2 S  ø82', {
    fill: '#aeafb3',
    tracking: 0.3,
  });
  dot(base, 145.6, 44.75, 0.51);

  frontElement({ radius: 42.83, optic: 31.3, lipDepth: 3.18, tint: 0x9886cf, pupil: 0.445 });
  return finish();
}
