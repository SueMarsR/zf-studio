import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PI, rad, revolve } from './primitives.js';
import { nikkor } from './nikkor.js';

export function create180_600(spec) {
  const {
    base,
    zoom,
    body,
    tube,
    dark,
    edge,
    mount,
    control,
    pushButton,
    print,
    turn,
    band,
    rib,
    radial,
    dot,
    zoomScale,
    frontElement,
    finish,
  } = nikkor(spec, { fineGrooves: true, bottom: spec.foot.bottom });
  mount({ innerEnd: 300, collarEnd: 30, limiter: true });
  turn(base, tube, [
    [29.64, 34.71],
    [30.23, 35.21],
    [42.22, 39.9],
    [46.25, 40.18],
    [48.13, 43.11],
    [49.99, 43.11],
  ]);
  tripod(base, body, edge, tube, dark, radial);
  turn(base, tube, [
    [70.95, 42.58],
    [72.38, 42.71],
    [75.08, 44.02],
    [75.29, 44.03],
  ]);
  band(base, body, 75.17, 109.76, 44, 0.31);
  print(base, 44.09, 98.24, 0, 21.1, 5.55, 'NIKKOR', { font: '600' });
  print(base, 44.09, 87.79, 0, 49, 6.38, '180-600/5.6-6.3', { tracking: 0.35 });
  print(base, 44.09, 93.5, rad(-90), 20, 7.6, 'Nikon', { font: 'italic 900', sideways: true });
  dot(base, 76.62, 44, 0.63);
  dot(base, 76.62, 44, 0.63, rad(-90));
  turn(base, tube, [
    [109.51, 43.95],
    [112.57, 44.82],
    [114.31, 45.52],
    [115, 45.53],
  ]);
  control(114.88, 128.04, 46.09);
  band(base, tube, 128.19, 130.71, 45.35, 0.42);
  band(base, body, 130.81, 147.86, 45.69, 0.42);
  print(base, 45.75, 145.22, 0, 0.97, 3.75, (ctx, w, h) =>
    ctx.fillRect(-w * 0.44, -h * 0.47, w * 0.88, h * 0.94)
  );
  turn(zoom, body, [
    [147.88, 45.09],
    [148.23, 46.04],
    [156.28, 47.93],
    [156.97, 47.98],
    [157.31, 47.75],
  ]);
  zoomScale(152.47, 47.04, 0.234, [0, 8, 29, 45, 58, 70], { width: 9.7, height: 4.1 });
  band(zoom, dark, 157.19, 207.89, 47.33);
  rib(zoom, 157.22, 207.85, 48.15, 189, 0.73);
  band(zoom, tube, 207.92, 210.7, 47.93, 0.42);
  band(base, dark, 210.72, 236.84, 47.29);
  band(base, body, 211.35, 235.49, 48.21, 1.3);
  for (let i = 0; i < 4; i++) pushButton(223.36, 48.2, (i * PI) / 2, i === 3, 1.03);
  band(base, tube, 236.73, 295.55, 47.16);
  rib(base, 237.13, 279.09, 48.3, 185, 0.61, 53.6);
  rib(base, 279.28, 286.92, 53.66, 185, 0.55);
  rib(base, 287.15, 294.28, 53.66, 185, 0.55);
  turn(base, body, [
    [294.1, 53.08],
    [297.65, 55],
    [305.56, 55],
    [305.82, 54.75],
    [305.9, 53.62],
  ]);
  print(base, 55.12, 302.58, 0, 74, 3.56, 'NIKKOR Z 180-600mm 1:5.6-6.3 VR  ø95', {
    tracking: 0.24,
    fill: '#b6b7bb',
  });
  dot(base, 305.58, 54.96, 0.61);
  band(base, tube, 305.92, 311.7, 53.7);

  frontElement({
    radius: 53.37,
    optic: 45.45,
    lipDepth: 4.14,
    steps: 3,
    sag: 3.35,
    tint: 0xc9aa75,
    pupil: 0.54,
  });
  return finish();
}

function tripod(batch, body, edge, tube, dark, radial) {
  batch(
    tube,
    revolve([
      [49.81, 42.15],
      [50.27, 43.46],
      [70.13, 43.46],
      [70.9, 42.5],
    ])
  );
  batch(
    body,
    revolve([
      [50.84, 42.92],
      [51.67, 44.09],
      [69.65, 44.09],
      [70.4, 42.96],
    ])
  );
  for (const angle of [rad(-68), rad(68)]) {
    const lug = (r, h, w, z, mat) =>
      radial(batch, mat, new RoundedBoxGeometry(w, h, 4.3, 2, 0.52), angle, z, r);
    lug(44.63, 14.1, 20.4, 60.5, tube);
    lug(46.4, 13.2, 7.3, 60.5, edge);
    lug(47.41, 7.7, 8.4, 60.5, dark);
    lug(48.38, 6.9, 6.16, 60.5, body);
  }
  const foot = new THREE.Shape();
  foot.moveTo(51.9, -40.8);
  foot.lineTo(52.3, -56.6);
  foot.lineTo(68.4, -78.6);
  foot.lineTo(71.4, -79.6);
  foot.lineTo(145, -79.6);
  foot.lineTo(147, -78.6);
  foot.lineTo(147, -73.9);
  foot.lineTo(145, -72.8);
  foot.lineTo(86.8, -71.1);
  foot.bezierCurveTo(74.7, -71, 69.43, -63.83, 69.43, -40.7);
  foot.closePath();
  const g = new THREE.ExtrudeGeometry(foot, {
    steps: 1,
    depth: 23.6,
    bevelEnabled: true,
    bevelThickness: 1.32,
    bevelSize: 1.32,
    bevelSegments: 4,
  });
  g.translate(0, 0, -11.8).rotateY(-PI / 2);
  batch(body, g);
  batch(dark, new RoundedBoxGeometry(22, 1, 71, 2, 0.35).translate(0, -80.5, 109));
  const pivot = (mat) => (g) => radial(batch, mat, g.translate(0, -54, 0), -PI / 2, 60.34, 11);
  pivot(tube)(
    revolve([
      [0, 9.35],
      [5.7, 9.35],
      [6.01, 8.7],
      [6.01, 7.8],
    ])
  );
  pivot(edge)(
    revolve([
      [6, 8.3],
      [10.71, 8.3],
      [11.23, 7.62],
      [11.23, 0],
    ])
  );
  pivot(body)(
    revolve(
      [
        [6.11, 8.14, 0.34],
        [10.32, 8.14, 0.34],
      ],
      54
    )
  );
  for (const z of [95, 123]) {
    batch(
      tube,
      revolve([
        [0, 4.52],
        [0.23, 4.12],
        [0.24, 0],
      ])
        .rotateX(PI / 2)
        .translate(0, -80.74, z)
    );
  }
}
