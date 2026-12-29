import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bodyParts, finish, ink, leatherFinish, logotype } from './shared.js';

const tau = 2 * Math.PI;
const quarter = Math.PI / 2;

/** Dimensions in millimetres. Optical centre at (0,0,0), front normal +Z. */
export function createZ5II() {
  const body = new T.Group();
  body.name = 'Nikon Z5II';
  const enamel = finish(0x1d1e20, 0.46, 0.29);
  const polished = finish(0x121315, 0.29, 0.39);
  const edge = finish(0x333438, 0.4, 0.48);
  const dark = finish(0x0b0c0e, 0.56, 0.17);
  const rubber = finish(0x191a1c, 0.57, 0.07);
  const dial = finish(0x292a2d, 0.32, 0.54);
  const leather = finish(0x28282a, 1, 0.09, leatherFinish(34, 30));
  const chrome = finish(0xc4c6ca, 0.26, 0.86);
  const glass = finish(0x10151c, 0.13, 0.37);
  const red = finish(0xd62c28, 0.36, 0.12);
  const { batches, add, box, axis, print, knurl, assemble } = bodyParts(body, dial);
  function disc(m, x, y, z, r, h, dir = 'top', group = body, segments = r > 12 ? 80 : r > 2 ? 32 : 12) {
    return add(axis(new T.CylinderGeometry(r, r, h, segments), dir), m, x, y, z, group);
  }
  function ring(m, x, y, z, r, t, dir = 'front') {
    const g = new T.TorusGeometry(r, t, 6, r > 6 ? 48 : 24);
    return add(dir === 'top' ? g.rotateX(-quarter) : g, m, x, y, z);
  }
  function label(text, face, x, y, z, w, h, style = '600', color = ink) {
    return print(face, x, y, z, w, h, Math.ceil((w / h) * 48), 48, (c, W, H) => {
      c.fillStyle = color;
      c.font = style + ' 40px Arial, sans-serif';
      c.fillText(text, W / 2, H * 0.54, W - 4);
    });
  }

  // The main shell, rubber grip and finder are lofts. UVs follow distance
  // around the contour so the leather grain wraps all the way around the grip.
  function loft(material, layers) {
    const vertices = [],
      uvs = [],
      indices = [];
    const sides = layers[0].length;
    let length = 0;
    const distances = layers[0].map(([x, , z], i, points) => {
      if (i) length += Math.hypot(x - points[i - 1][0], z - points[i - 1][2]);
      return length;
    });
    const edge = layers[0];
    length += Math.hypot(edge[0][0] - edge.at(-1)[0], edge[0][2] - edge.at(-1)[2]);
    for (const [k, layer] of layers.entries()) {
      for (let i = 0; i <= sides; i++) {
        const p = layer[i % sides];
        vertices.push(...p);
        uvs.push(i === sides ? length : distances[i], p[1]);
        if (k && i < sides) {
          const b = k * (sides + 1) + i,
            a = b - sides - 1;
          indices.push(a, a + 1, b + 1, b + 1, b, a);
        }
      }
    }
    for (const top of [false, true]) {
      const layer = layers.at(top ? -1 : 0);
      const start = vertices.length / 3;
      const path = layer.map(([x, , z]) => new T.Vector2(x, z));
      for (const point of layer) {
        vertices.push(...point);
        uvs.push(point[0], point[2]);
      }
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(path, [])) {
        indices.push(start + a, start + (top ? c : b), start + (top ? b : c));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return add(g, material, 0, 0, 0);
  }

  function outline(y, l, r, f, b, radius) {
    const points = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = corner < 2 ? r - radius : l + radius;
      const cz = corner === 0 || corner === 3 ? f - radius : b + radius;
      for (let i = 0; i <= 6; i++) {
        const a = quarter * (corner + i / 6);
        points.push([cx + radius * Math.sin(a), y, cz + radius * Math.cos(a)]);
      }
    }
    return points;
  }
  const shell = (material, levels) =>
    loft(
      material,
      levels.map(([y, s, r]) => outline(y, -84.6 + s, 47.25 - s, -6.65 - s, -41.2 + s, r))
    );
  shell(enamel, [
    [-41.1, 2, 6],
    [-40.9, 1.2, 6.4],
    [-39.7, 0.55, 6.8],
    [-38.9, 0.4, 7],
  ]);
  shell(dark, [
    [-39, 0.52, 7],
    [-38.5, 0.45, 7],
  ]);
  shell(leather, [
    [-38.55, 0.3, 7],
    [-38.2, 0, 7],
    [-37.5, 0, 7],
    [25.45, 0, 7],
    [25.8, 0.14, 7],
  ]);
  shell(dark, [
    [25.76, 0.32, 7],
    [26.14, 0.3, 7],
  ]);
  shell(enamel, [
    [26, 0.15, 7],
    [26.3, 0, 7],
    [27, 0, 7],
    [32, 0.55, 7],
    [34.4, 1.1, 7],
    [35.25, 1.63, 7],
    [35.65, 2.43, 7],
  ]);

  // A finger recess below the shutter gives the grip its distinctive waist.
  // Each horizontal section sweeps up to the next along the same control points.
  function grip(y, left, right, front, back, slope = 0) {
    const mid = (left + right) * 0.5;
    const controls = [
      [left + 0.9, back + 3],
      [left, back + 7],
      [left, -9],
      [left, -2],
      [left + 0.5, front - 12],
      [left + 2.8, front - 5.8],
      [left + 7, front - 1.8],
      [mid - 0.5, front],
      [right - 6, front - 1.6],
      [right - 1, front - 6.5],
      [right, front - 15],
      [right + 0.1, -4],
      [right - 1, back + 4],
      [right - 6, back],
      [mid - 6, back],
    ];
    const curve = new T.CatmullRomCurve3(
      controls.map(([x, z]) => new T.Vector3(x, y - slope * z, z)),
      true
    );
    return curve
      .getPoints(controls.length * 4)
      .slice(0, -1)
      .map((p) => p.toArray());
  }
  loft(enamel, [
    grip(-41.2, -82.5, -57, 17, -34),
    grip(-40.8, -83.6, -55.7, 18, -35),
    grip(-39, -84.7, -54.9, 19, -36),
    grip(-38.5, -84.8, -54.8, 19.2, -36),
  ]);
  loft(leather, [
    grip(-38.5, -84.6, -54.8, 19.1, -35),
    grip(-38, -85, -54.5, 19.7, -35),
    grip(-32, -85.2, -54.2, 21.5, -35),
    grip(-23, -85.3, -54, 22.5, -35),
    grip(-10, -85.25, -54.4, 22.1, -35),
    grip(2, -85.25, -54.6, 19.6, -35),
    grip(9, -85.5, -54.6, 18.6, -35),
    grip(13, -85.4, -54.5, 19.4, -35),
    grip(16, -85.1, -53.4, 21, -35),
    grip(18.9, -84.8, -49.4, 22.1, -35),
    grip(20, -84.8, -48.1, 22.2, -35),
  ]);
  loft(enamel, [
    grip(19.8, -84.8, -48, 22.15, -35),
    grip(20.4, -84.95, -47.2, 22.55, -35),
    grip(22.1, -84.9, -46.9, 22.65, -35),
    grip(27.4, -84.7, -46.8, 22.25, -35),
    grip(30.1, -84.4, -46.9, 21.8, -35),
    grip(33.15, -84.1, -47.1, 21.45, -35, 0.085),
    grip(34.8, -83.2, -47.8, 20.8, -17, 0.105),
    grip(36.9, -82, -48.5, 19.7, -10, 0.2),
    grip(37.4, -81.1, -49, 18.8, -8.5, 0.205),
  ]);

  // Red inlay curving over the front edge of the card-door side.
  function piping(material, points, radius) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, 32, radius, 8, false), material, 0, 0, 0);
  }
  // Sample the same mould line as the grip to keep the inlay flush.
  const seam = grip(22.1, -84.9, -46.9, 22.65, -35);
  const heights = [
    26.4, 25.6, 24, 22.8, 21.8, 21.1, 20.9, 20.88, 21.1, 21.46, 21.77, 22, 22.13, 22.22, 22.28, 22.33,
    22.37, 22.4, 22.45,
  ];
  const sweep = heights.map((y, i) => [seam[i + 7][0], y, seam[i + 7][2]]);
  piping(dark, sweep, 0.87);
  piping(
    red,
    sweep.map(([x, y, z], i) => {
      const a = T.MathUtils.smoothstep(i, 9, 20) * quarter;
      return [x - 0.46 * Math.cos(a), y, z + 0.46 * Math.sin(a)];
    }),
    0.61
  );

  // The command wheels sit in recesses on the front nose and rear shoulder.
  box(dark, -64.8, 25.3, 21.25, 19.45, 5.1, 3.6, 1.1);
  disc(polished, -64.8, 25.3, 13.05, 10.68, 4.08);
  knurl(-64.8, 25.3, 13.05, 10.95, 3.7, 72);
  disc(dark, -73.6, 34.1, -30, 11.1, 2.8);
  disc(polished, -73.6, 34.75, -30, 10.15, 5.55);
  knurl(-73.6, 34.88, -30, 10.45, 4.95, 66);
  disc(enamel, -73.6, 37.58, -30, 9.65, 0.23);

  // Tilt the release cluster towards the photographer's index finger,
  // including the separate ring for OFF/ON, and the print on its bezel.
  function onGrip(make) {
    const before = new Map([...batches.get(body)].map(([m, gs]) => [m, gs.length]));
    make();
    for (const [m, geometries] of batches.get(body)) {
      for (const g of geometries.slice(before.get(m) ?? 0))
        g.rotateX(Math.atan(0.205)).translate(0, 37.4, 0);
    }
  }
  onGrip(() => {
    const x = -64.4,
      z = 11.9;
    disc(dark, x, 0.1, z, 9.45, 0.45);
    disc(polished, x, 0.7, z, 9.16, 1.05);
    ring(enamel, x, 1.23, z, 8.94, 0.18, 'top');
    disc(dark, x, 1.65, z, 6.15, 0.92);
    disc(dial, x, 2.03, z, 5.45, 0.85);
    const cap = new T.SphereGeometry(4.9, 32, 10, 0, tau, 0, quarter).scale(1, 0.285, 1);
    add(cap, polished, x, 2.24, z);
    box(polished, x + 3.85, 1.78, z + 5.6, 3.8, 1.63, 5.1, 0.55, 0.58);
    for (let i = -1; i <= 1; i++)
      box(edge, x + 3.98 + i * 0.81, 2.61, z + 5.85 - i * 0.52, 0.35, 0.28, 2.55, 0.1, 0.58);
    print('top', x, 1.29, z, 18.4, 18.4, 248, 248, (c) => {
      c.translate(124, 124);
      c.font = 'bold 28px Arial, sans-serif';
      for (const [text, angle] of [
        ['OFF', 0.29],
        ['ON', -0.53],
      ]) {
        c.save();
        c.rotate(angle);
        c.fillText(text, 0, 99);
        c.restore();
      }
    });
    disc(chrome, -68.4, 0.17, 1.4, 0.88, 0.26);
    for (const [bx, bz, txt] of [
      [-54.6, 2.1, ''],
      [-64, -3, 'ISO'],
      [-77, 4.8, '±'],
    ]) {
      disc(dark, bx, 0.28, bz, 3.85, 0.8);
      ring(edge, bx, 0.59, bz, 3.5, 0.24, 'top');
      disc(polished, bx, 1.05, bz, 2.99, 1.24);
      ring(dial, bx, 1.54, bz, 2.73, 0.2, 'top');
      if (txt) label(txt, 'top', bx, 1.79, bz, 4.38, txt === 'ISO' ? 2.5 : 4.1, 'bold');
      else disc(red, bx, 1.72, bz, 1.16, 0.18);
    }
  });

  // Selection mark points left in the camera's top view. Positive Y steps
  // of π/4 align A, M, U3, U2, U1, AUTO, P and S with that mark in turn.
  const mode = new T.Group();
  mode.name = 'modeDial';
  mode.position.set(-38.4, 42.6, -20.8);
  body.add(mode);
  disc(dark, -38.4, 36.02, -20.8, 12.2, 1.16);
  disc(dial, 0, -3.2, 0, 11.69, 5.8, 'top', mode);
  knurl(0, -3.42, 0, 12, 5.35, 72, mode);
  disc(dark, 0, -0.26, 0, 11.58, 0.44, 'top', mode);
  ring(dark, -38.4, 42.42, -20.8, 5.89, 0.23, 'top');
  disc(enamel, -38.4, 42.37, -20.8, 5.58, 0.46);
  box(chrome, -35.4, 42.69, -20.8, 4.55, 0.17, 0.69, 0.08);
  print(
    'top',
    0,
    0.015,
    0,
    23.2,
    23.2,
    384,
    384,
    (c) => {
      c.translate(192, 192);
      ['A', 'M', 'U3', 'U2', 'U1', 'AUTO', 'P', 'S'].forEach((text, i) => {
        c.save();
        c.rotate((i * tau) / 8);
        c.translate(-144, 0);
        if (text === 'AUTO') {
          c.fillStyle = '#49de4c';
          c.font = 'bold 24px Arial,sans-serif';
          c.fillText(text, -10, 1, 60);
          c.fillRect(21, -19, 27, 38);
          c.beginPath();
          c.arc(34, 0, 9, 0, tau);
          c.fillStyle = '#151816';
          c.fill();
        } else {
          c.font = 'bold 47px Arial,sans-serif';
          c.fillText(text, 0, 2, 60);
        }
        c.restore();
      });
    },
    mode
  );

  // The finder widens into the lens mount. The front slope has a 45° section
  // for the wordmark, then rolls over to meet the shoe.
  const hood = [
    [6, 38, -2.45, -28, 4],
    [20, 32.4, -2.25, -36, 4],
    [26, 29.8, -1.95, -46, 4],
    [32, 26.8, -1.55, -46.4, 4],
    [40.6, 22.85, -1.05, -46.25, 5.6],
    [41.1, 22.6, -1.25, -46.1, 5.5],
    [51.8, 18.2, -11.95, -44.8, 4],
    [53.1, 17.42, -13.6, -44.55, 3.7],
    [54.2, 16.15, -15.5, -44.38, 3.4],
    [55, 15, -17.9, -44, 3.2],
    [55.5, 13.8, -20.7, -43, 2.8],
    [55.7, 12.6, -22.25, -42.5, 2.35],
  ];
  loft(
    enamel,
    hood.map(([y, x, f, b, r]) =>
      outline(y, -x, x, f, b, r).map(([px, py, pz]) => {
        // The shoulders are narrower at the back to clear the DISP and delete keys.
        const inset = Math.max(0, x - 22.4) * T.MathUtils.smoothstep(-pz, 22, 40);
        return [px - Math.sign(px) * inset, py, pz];
      })
    )
  );
  print('front', 0, 0, 0, 25.5, 6.45, 345, 90, (c) => logotype(c, -0.28, 24))
    .rotateX(-Math.PI / 4)
    .translate(0, 46.9, -6.86);
  const zBadge = (c) => {
    c.fill(new Path2D('M5 6H99L36 71H94L87 78H18L81 13H0ZM20 18H72L64 25H13ZM95 18H105L49 66H39Z'));
  };
  print('front', -37.2, 0, 0, 6.95, 5.86, 108, 84, (c) => {
    c.strokeStyle = '#0a0b0c';
    c.lineWidth = 8;
    c.stroke(new Path2D('M3 9H96L37 74H89M14 22H69M100 20L54 64'));
    c.fillStyle = '#999b9c';
    zBadge(c);
  })
    .rotateX(-0.106)
    .translate(0, 30.95, -6.9);
  print('top', 31.2, 35.75, -29.2, 10.4, 4.35, 208, 84, (c) => {
    zBadge(c);
    c.font = '500 71px Arial, sans-serif';
    c.fillText('5', 139, 53);
    c.font = 'bold 55px Georgia, serif';
    c.fillText('Ⅱ', 182, 53, 43);
  });
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 6;
    disc(
      dark,
      31.6 + (i ? 1.67 * Math.cos(a) : 0),
      35.674,
      -21.7 + (i ? 1.67 * Math.sin(a) : 0),
      0.49,
      0.1
    );
  }
  ring(dark, 31.6, 35.71, -15.1, 0.93, 0.098, 'top');
  box(dark, 31.6, 35.74, -15.1, 3.7, 0.1, 0.17);
  disc(dark, -57.4, 35.76, -19.4, 4.36, 0.5);
  disc(enamel, -57.4, 36.51, -19.4, 3.77, 1.38);
  ring(edge, -57.4, 37.09, -19.4, 3.47, 0.22, 'top');
  print('top', -57.4, 37.34, -19.4, 5.35, 4, 102, 76, (c) => {
    c.lineWidth = 5;
    c.strokeRect(8, 11, 74, 54);
    for (let i = 0; i < 5; i++) c.fillRect(15 + i * 12, 34 - 14 * Math.sin(i * 0.8), 7, 9);
    c.beginPath();
    c.moveTo(53, 42);
    c.lineTo(100, 42);
    c.lineTo(77, 55);
    c.closePath();
    c.fill();
  });

  // Insulated hot-shoe base, contact plate, spring rails and five contacts.
  box(dark, 0, 55.96, -33.25, 23.6, 1.1, 21.6, 0.51);
  box(polished, 0, 56.6, -33.25, 20.8, 0.35, 19.8, 0.14);
  for (const s of [-1, 1]) {
    box(chrome, 10.5 * s, 57.53, -33.25, 0.89, 2.4, 18.6, 0.27);
    box(chrome, 8.48 * s, 58.69, -33.25, 4.63, 0.62, 18.6, 0.18);
    box(edge, 8.4 * s, 57.04, -33.25, 2.9, 0.6, 17, 0.18);
    box(dark, 20.18 * s, 47.24, -20.68, 0.84, 1.07, 3.32, 0.4);
  }
  for (const [x, z, r] of [
    [0, -33.3, 1.75],
    [-2.5, -38.5, 0.88],
    [2.5, -38.5, 0.88],
    [-2.5, -30, 0.84],
    [0, -27.8, 0.82],
  ])
    disc(chrome, x, 56.93, z, r, 0.31);

  // Z bayonet and the light baffles visible during a lens change.
  disc(enamel, 0, 0, -4.9, 39.55, 5.1, 'front');
  disc(polished, 0, 0, -2.41, 37.46, 1.73, 'front');
  disc(edge, 0, 0, -1.71, 34.16, 1.05, 'front');
  disc(chrome, 0, 0, -0.62, 32.48, 1.24, 'front');
  disc(dark, 0, 0, 0.028, 27.55, 0.085, 'front');
  box(edge, 0, 0, 0.08, 37.4, 25.25, 0.12);
  box(glass, 0, 0, 0.17, 35.9, 23.9, 0.1);
  print('front', 0, 0, 0.24, 35.9, 23.9, 192, 128, (c, w, h) => {
    const tint = c.createLinearGradient(0, 0, w, h);
    tint.addColorStop(0, '#324845');
    tint.addColorStop(0.33, '#557078');
    tint.addColorStop(0.64, '#373753');
    tint.addColorStop(1, '#2f4649');
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
  });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.25) * tau) / 8,
      x = 30 * Math.cos(a),
      y = 30 * Math.sin(a);
    disc(dark, x, y, 0.038, 1.12, 0.105, 'front');
    disc(edge, x, y, 0.13, 0.91, 0.12, 'front');
    box(dark, x, y, 0.2, 1.18, 0.22, 0.06);
    box(dark, x, y, 0.2, 0.22, 1.18, 0.06);
  }
  disc(chrome, 0, 35.8, -1.56, 0.81, 0.75, 'front');
  for (const [x, y, angle, name] of [
    [-40, 0.85, 0, 'Fn1'],
    [-35, -20.2, 0.53, 'Fn2'],
    [41.4, 0, 0, ''],
  ]) {
    const width = name ? 7.95 : 10.3,
      height = name ? 12.05 : 15.6;
    function key(m, w, h, d, z) {
      const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(2.25, d * 0.48));
      add(g.rotateZ(angle), m, x, y, z);
    }
    key(enamel, width + 2, height + 2, 5.85, -4.8);
    key(dark, width, height, 4.86, -3.91);
    key(polished, width - 1.85, height - 1.78, 4.16, -2.83);
    key(rubber, width - 3, height - 3, 0.76, -0.78);
  }
  label('Fn1', 'front', -40, -6.27, -1.69, 5, 2.5);
  label('Fn2', 'front', -38.27, -13.1, -1.71, 5, 2.5);
  disc(dark, 39.33, 31.12, -7.31, 3.35, 1.36, 'front');
  disc(glass, 39.33, 31.12, -6.64, 3.01, 0.58, 'front');

  // Shoulder strap sockets are offset, since the shutter side is deeper.
  for (const [x, y, z, s] of [
    [45.35, 31.6, -22.4, 1],
    [-81.56, 33.2, -14.4, -1],
  ]) {
    disc(edge, x, y, z, 4.08, 2.1, 'side');
    disc(chrome, x + s * 1.15, y, z, 3.65, 1.6, 'side');
    box(chrome, x + s * 2.35, y + 0.41, z, 3.4, 5.5, 2.8, 1);
    ring(chrome, x + s * 4.13, y + 1.16, z, 2.54, 0.92);
  }

  // Twin rubber port covers on the connector side.
  box(dark, 46.58, -8.34, -24.2, 2.23, 59.3, 29.65, 0.96);
  box(rubber, 47.1, -8.34, -24.2, 1.85, 58.64, 29.15, 0.87);
  for (const [y, z, h, w] of [
    [11.25, -16.9, 18.25, 13.8],
    [-6.1, -16.9, 16.2, 13.8],
    [-0.7, -31.1, 41.5, 13.55],
  ]) {
    box(dark, 47.25, y, z, 1.98, h, w, 0.89);
    box(enamel, 47.52, y, z, 1.88, h - 0.74, w - 0.72, 0.8);
  }
  const emboss = '#66686b';
  label('MIC', 'side', 48.55, 10.9, -16.8, 7.2, 3.5, 'bold', emboss);
  label('Ω / ▱', 'side', 48.55, -5.8, -16.8, 9.25, 3.7, 'bold', emboss);
  label('USB', 'side', 48.55, 11.4, -31.1, 7.2, 3.15, 'bold', emboss);
  label('HDMI', 'side', 48.55, 0, 0, 10.9, 3.45, '900', emboss)
    .rotateX(-quarter)
    .translate(0, -5.3, -31.1);
  // Memory-card latch, seam and a moulded thumb rest.
  box(dark, -85.03, 1.35, -19.42, 1.31, 48.1, 14.44, 0.59);
  box(enamel, -85.28, 1.35, -19.42, 1.13, 47.45, 13.83, 0.53);
  box(polished, -85.86, 1.8, -16.85, 0.47, 22.1, 0.95, 0.19);
  label('▣ CARD', 'side', 0, 0, 0, 13.1, 3.45, 'bold', emboss)
    .rotateY(Math.PI)
    .rotateX(-quarter)
    .translate(-85.94, 1.3, -22.35);
  loft(
    leather,
    [
      [-23.15, -84.6, -69.5, -25, -43.7],
      [-22.45, -85, -69, -25, -44.1],
      [-6, -85.15, -68.4, -25, -44.3],
      [0, -85.19, -66.55, -25, -44.8],
      [6, -85.31, -64, -25, -45.7],
      [11, -85.44, -63.9, -25, -47.3],
      [15, -85.35, -63.93, -25, -47.55],
      [18, -85.1, -64.2, -25, -46.4],
      [22.6, -84.6, -65.15, -25, -43.2],
      [23.76, -83, -66, -26, -42.1],
    ].map(([y, l, r, f, b]) => outline(y, l, r, f, b, 4.5))
  );

  // Rear casting, eye sensor and the soft rectangular eyecup.
  loft(
    enamel,
    [
      [-40.85, -81, 42, -35, -42.3],
      [-39.3, -82, 43, -35, -43.2],
      [19.3, -82.1, 43, -35, -43.2],
      [20.8, -82.1, 43, -35, -42.7],
      [23, -81.7, 43, -35, -42.1],
      [31.4, -79.5, 43, -35, -37.6],
    ].map(([y, l, r, f, b]) => outline(y, l, r, f, b, Math.min(3.5, (f - b) * 0.48)))
  );
  box(polished, 0, 36.96, -45.12, 44.3, 32.75, 7.1, 3.41);
  box(enamel, 0, 37.15, -48.8, 42.37, 31.75, 5.2, 2.45);
  box(rubber, 0, 37.55, -52.87, 41.7, 30.5, 6.7, 3.2);
  // Rounded tapered sections along Z form the lip, hollow on the eye side.
  function cupSection(width, height, r, z) {
    return outline(-z, -width / 2, width / 2, height / 2, -height / 2, r).map(([x, y, h]) => [
      x + Math.sign(x) * (-0.14 * h),
      y,
      h,
    ]);
  }
  const cupSections = [
    [38.6, 28.25, 6.8, -54],
    [40.65, 29.9, 7.23, -55.3],
    [40.55, 29.85, 7.15, -58],
    [39.2, 28.65, 7, -59.7],
    [37.7, 27.8, 6.4, -60.37],
    [35.5, 25.6, 5, -60.5],
    [33.6, 24.21, 4.75, -59.9],
    [32.65, 23.4, 4.54, -58.95],
    [32.55, 23.25, 4.5, -56.43],
  ];
  loft(
    rubber,
    cupSections.map((params) => cupSection(...params))
  )
    .rotateX(-quarter)
    .translate(0, 37.6, 0);
  box(dark, 0, 36.8, -56.58, 24.45, 18.15, 1.81, 0.88);
  box(enamel, 0, 36.8, -57.39, 22.18, 16.4, 1.01, 0.48);
  box(polished, 0, 36.8, -57.76, 18.69, 14.8, 1, 0.49);
  box(glass, 0, 36.8, -58.09, 16.42, 12.95, 0.74, 0.33);
  box(dark, 0, 47, -57.71, 7.6, 4.4, 2.35, 1.1);
  box(glass, 0, 47, -58.89, 5.2, 2.44, 0.21, 0.08);
  print('back', 0, 36.8, -58.5, 16.2, 12.82, 163, 128, (c, w, h) => {
    const glow = c.createRadialGradient(72, 65, 22, 72, 65, 96);
    glow.addColorStop(0, '#0f151535');
    glow.addColorStop(0.72, '#634e285e');
    glow.addColorStop(0.97, '#d6b666a8');
    glow.addColorStop(1, '#66463121');
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
  });
  disc(dark, -22.16, 40.7, -39, 4.73, 2.2, 'side');
  disc(dial, -24, 40.7, -39, 4.12, 3.12, 'side');
  disc(polished, -25.56, 40.7, -39, 3.55, 0.4, 'side');
  label('−  +', 'side', 0, 0, 0, 5.8, 2.75).rotateY(Math.PI).translate(-25.8, 40.7, -39);
  disc(dark, 19.2, 47.82, -33.3, 3.07, 2.3, 'side');
  disc(dial, 20.56, 47.82, -33.3, 2.52, 1.33, 'side');
  label('▣', 'side', 21.29, 47.82, -33.3, 3.2, 3.5);

  // Swivel hinge and closed vari-angle monitor, with its black mask and
  // separate reflective cover glass around a 3.2-inch, 3:2 image area.
  box(dark, -2.63, -10.19, -43.16, 88.3, 59.86, 5.82, 2.84);
  box(enamel, -2.63, -10.19, -45.35, 86.95, 58.83, 4.33, 2.11);
  box(polished, -3.78, -10.12, -47.49, 80.93, 55.86, 0.62, 0.28);
  box(glass, -1.73, -9.99, -47.82, 67.62, 45.08, 0.36, 0.17);
  print('back', -1.73, -9.99, -48.05, 67.62, 45.08, 270, 180, (c, w, h) => {
    const shadow = c.createLinearGradient(0, 0, w, h);
    shadow.addColorStop(0, '#899bb535');
    shadow.addColorStop(0.35, '#6379952a');
    shadow.addColorStop(0.36, '#293c541c');
    shadow.addColorStop(0.87, '#17182e24');
    c.fillStyle = shadow;
    c.fillRect(0, 0, w, h);
  });
  disc(dark, 44.74, -10.08, -43.15, 4.44, 52.53);
  disc(enamel, 44.74, -10.08, -43.17, 4.61, 37.48);
  for (const y of [-33.55, 13.39]) {
    disc(polished, 44.74, y, -43.12, 4.59, 8.58);
    disc(enamel, 44.74, y, -43.12, 4.67, 8.13);
  }
  box(dark, -48.25, -10.2, -43.48, 3.34, 15.1, 1.97, 0.95);

  // Buttons on the sloping shoulder and flat rear control cluster.
  function button(x, y, z, r, text, size = 2.4) {
    disc(dark, x, y, z + 1.29, r + 0.56, 3.36, 'front');
    disc(polished, x, y, z - 0.27, r, 1.42, 'front');
    ring(dial, x, y, z - 0.88, r - 0.46, 0.32);
    disc(enamel, x, y, z - 1.04, r - 0.51, 0.39, 'front');
    if (text) label(text, 'back', x, y, z - 1.32, 2 * r - 1.13, size);
  }
  button(40.14, 26.63, -41.9, 3.51);
  print('back', 40.14, 26.63, -43.26, 4.15, 3.62, 52, 46, (c) => {
    c.lineWidth = 3.5;
    c.strokeRect(2, 5, 35, 24);
    c.beginPath();
    c.moveTo(42, 10);
    c.lineTo(42, 35);
    c.lineTo(9, 35);
    c.moveTo(49, 15);
    c.lineTo(49, 42);
    c.lineTo(16, 42);
    c.stroke();
  });
  button(30.04, 26.63, -41.9, 3.51);
  print('back', 30.04, 26.63, -43.23, 3.44, 3.44, 44, 44, (c) => {
    c.lineWidth = 3.5;
    c.strokeRect(8, 13, 28, 27);
    c.fillRect(2, 6, 40, 4);
    c.fillRect(16, 1, 12, 5);
    for (const x of [15, 21, 27]) c.fillRect(x, 18, 2, 17);
  });
  box(dark, 35.1, 26.63, -41.36, 0.73, 5.48, 1.4, 0.36);
  disc(polished, -35.91, 27.05, -41.48, 6.33, 4.49, 'front');
  box(polished, 0, 0, 0, 10.34, 4.65, 3.54, 1.28).rotateZ(0.31).translate(-40.24, 25.83, -43.36);
  box(edge, 0, 0, 0, 2.4, 0.67, 0.63, 0.24).rotateZ(0.31).translate(-43, 24.8, -45.25);
  button(-35.91, 27.58, -44.24, 4.57, 'DISP', 2.11);
  label('▣', 'back', -27.53, 28.64, -41.53, 3.85, 3.11);
  label('◀', 'back', -27.53, 23.23, -42.43, 3.54, 2.51);
  disc(enamel, -56.1, 27.44, -42.34, 5.32, 5.45, 'front');
  button(-56.1, 27.94, -45.42, 3.82, 'AF-ON', 1.93);
  button(-56.1, 13.99, -43.62, 5.58);
  disc(dark, -56.1, 13.99, -45.28, 3.88, 1.54, 'front');
  disc(rubber, -56.1, 13.99, -46.39, 3.29, 1.33, 'front');
  for (let ix = -2; ix <= 2; ix++)
    for (let iy = -2; iy <= 2; iy++)
      if (ix * ix + iy * iy <= 5)
        disc(polished, -56.1 + ix * 1.15, 13.99 + iy * 1.15, -47.05, 0.41, 0.27, 'front');
  button(-58.43, 2.3, -43.53, 3.7, '𝑖', 4.34);
  button(-59.36, -11.72, -43.57, 8.6);
  ring(polished, -59.36, -11.72, -44.92, 7.08, 0.49);
  for (let i = 0; i < 4; i++) {
    const a = i * quarter;
    box(edge, 0, 7.02, 0, 0.73, 1.4, 0.23, 0.1).rotateZ(a).translate(-59.36, -11.72, -45.41);
  }
  button(-59.36, -11.72, -45.26, 3.01, 'OK', 2.48);
  for (const [x, y, txt] of [
    [-54.05, -25.47, '+'],
    [-54.05, -34.47, '−'],
    [-64.55, -25.47, 'MENU'],
    [-64.55, -34.47, '▶'],
  ]) {
    const zoom = x === -54.05;
    button(x, y, -43.9, 3.52, zoom ? '' : txt, txt === 'MENU' ? 1.86 : 3.11);
    if (zoom) {
      ring(chrome, x + 0.45, y + 0.33, -45.23, 1.26, 0.13);
      box(chrome, 0, 0, 0, 0.25, 1.98, 0.19, 0.07)
        .rotateZ(-0.43)
        .translate(x - 0.57, y - 1.59, -45.24);
      label(txt, 'back', x + 0.45, y + 0.33, -45.29, 2.1, 2.33);
    }
  }
  label('?', 'back', -58.59, -37.9, -43.32, 2.22, 3.23);
  box(polished, -54.1, -30, -43.51, 4.95, 1.12, 1.73, 0.54);
  disc(dark, -49.8, -20.6, -43.35, 0.8, 0.29, 'front');

  // Baseplate, battery bay, locating screws and tripod thread.
  disc(dark, 0, -41.18, -17.6, 4.63, 0.18);
  disc(chrome, 0, -41.33, -17.6, 3.64, 0.26);
  disc(dark, 0, -41.44, -17.6, 2.65, 0.11);
  box(dark, -69.2, -41.22, -9.2, 21.55, 0.24, 45.9, 0.1);
  box(enamel, -69.2, -41.35, -9.2, 20.72, 0.23, 44.95, 0.11);
  box(edge, -69.2, -41.46, -20, 7.25, 0.07, 4.37);
  for (const x of [-79, -47, -21, 25, 41])
    for (const z of [-12, -34]) {
      disc(dark, x, -41.15, z, 1.3, 0.25);
      box(edge, x, -41.32, z, 1.46, 0.08, 0.29);
      box(edge, x, -41.32, z, 0.29, 0.08, 1.46);
    }
  return assemble();
}
