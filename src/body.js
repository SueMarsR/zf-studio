import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = 2 * Math.PI;
const quarter = Math.PI / 2;

// Tileable cellular height field. Soft ridges, slight distortion and grain give
// the vulcanite its pebbled appearance even when the camera is turned to the light.
function leatherFinish() {
  const n = 32,
    size = 384;
  let seed = 9173;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const sites = Array.from({ length: n * n }, () => [rand(), rand()]);
  const data = new Uint8Array(size * size * 4),
    tone = new Uint8Array(data.length);
  for (let i = 0; i < size * size; i++) {
    const u = ((i % size) * tau) / size,
      v = (Math.floor(i / size) * tau) / size;
    const x = (u * n) / tau + 0.08 * Math.cos(v * 15) + 0.13 * Math.sin(u * 9 + v * 5);
    const y =
      (v * n) / tau + 0.14 * Math.sin(u * 12 - v * 6) + 0.04 * Math.cos(v * 32) + 0.34 * Math.sin(u * 7);
    const cx = Math.floor(x),
      cy = Math.floor(y);
    let a = Infinity,
      b = Infinity;
    for (let j = cy - 1; j <= cy + 1; j++)
      for (let k = cx - 1; k <= cx + 1; k++) {
        const p = sites[((j + n) % n) * n + ((k + n) % n)];
        const d = (p[0] + k - x) ** 2 + (p[1] + j - y) ** 2;
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
    const height = Math.max(
      0,
      (1 - Math.exp(-5 * (Math.sqrt(b) - Math.sqrt(a)))) * 0.72 + 0.2 * (1 - a) + 0.08 * rand()
    );
    data[i * 4] = height * 255;
    data[i * 4 + 1] = 217 - height * 126;
    tone[i * 4] = tone[i * 4 + 1] = tone[i * 4 + 2] = 22 + 225 * height ** 1.55;
    tone[i * 4 + 3] = data[i * 4 + 3] = 255;
  }
  const tile = (pixels) => {
    const m = new T.DataTexture(pixels, size, size);
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.repeat.set(1 / 49, 1 / 39);
    m.magFilter = T.LinearFilter;
    m.minFilter = T.LinearMipmapLinearFilter;
    m.generateMipmaps = true;
    m.anisotropy = 4;
    m.needsUpdate = true;
    return m;
  };
  const relief = tile(data);
  return { bumpMap: relief, bumpScale: 0.52, roughnessMap: relief, map: tile(tone) };
}

// Nikon's vintage, nearly upright lettering on the pentaprism.
function logotype(c) {
  c.save();
  c.transform(1, 0, -0.025, 1, 3, 0);
  const path = new Path2D(
    'M0 4 H19 L56 52 V4 H74 V82 H56 L18 32 V82 H0 Z ' +
      'M87 5 H105 V18 H87 Z M87 27 H105 V82 H87 Z ' +
      'M118 4 H136 V48 L159 27 H183 L157 50 L185 82 H161 L144 61 L136 68 V82 H118 Z ' +
      'M253 27 H270 V34 Q277 25 291 25 Q314 25 314 49 V82 H296 V52 ' +
      'Q296 39 285 39 Q271 39 271 54 V82 H253 Z'
  );
  path.ellipse(214, 54.5, 31.5, 29.5, 0, 0, tau);
  path.moveTo(227.5, 54.5);
  path.ellipse(214, 54.5, 13.5, 16, 0, 0, tau);
  c.fill(path, 'evenodd');
  c.restore();
}

/** Dimensions in millimetres. Optical centre at (0,0,0), front normal +Z. */
export function createBody() {
  const body = new T.Group();
  body.name = 'Nikon Z f';
  const finish = (color, roughness, metalness = 0, options = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
  const enamel = finish(0x202124, 0.28, 0.58);
  const polished = finish(0x18191b, 0.21, 0.58);
  const edge = finish(0x383a3e, 0.31, 0.65);
  const dark = finish(0x0b0c0e, 0.48, 0.17);
  const rubber = finish(0x191a1c, 0.57, 0.07);
  const dial = finish(0x292a2d, 0.32, 0.54);
  const leather = finish(0x262524, 1, 0.08, leatherFinish());
  const chrome = finish(0xc4c6ca, 0.26, 0.86);
  const glass = finish(0x10151c, 0.13, 0.37);
  const red = finish(0xc42923, 0.36, 0.12);
  const ink = '#f5f4f0';

  // Combine all static parts by material. Leave the dials articulated.
  const batches = new Map();
  function add(geometry, material, x, y, z, group = body) {
    if (!batches.has(group)) batches.set(group, new Map());
    const bucket = batches.get(group);
    if (!bucket.has(material)) bucket.set(material, []);
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    bucket.get(material).push(g);
  }
  function box(m, x, y, z, w, h, d, r = 0, ry = 0, group = body) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    add(g.rotateY(ry), m, x, y, z, group);
  }
  const axis = (g, dir) =>
    dir === 'front' ? g.rotateX(quarter) : dir === 'side' ? g.rotateZ(-quarter) : g;
  function disc(m, x, y, z, r, h, dir = 'top', group = body, segments = r > 8 ? 80 : 32) {
    add(axis(new T.CylinderGeometry(r, r, h, segments), dir), m, x, y, z, group);
  }
  function ring(m, x, y, z, r, t, dir = 'front') {
    const g = new T.TorusGeometry(r, t, 8, r > 4 ? 64 : 24);
    add(dir === 'top' ? g.rotateX(-quarter) : g, m, x, y, z);
  }
  function trim(m, a, b, r = 0.13) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const dir = end.clone().sub(start),
      centre = start.lerp(end, 0.5);
    const g = new T.CylinderGeometry(r, r, dir.length(), 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
    add(g, m, centre.x, centre.y, centre.z);
  }

  // Shared print atlas. Physical label sizes stay independent of screen DPI.
  const atlas = document.createElement('canvas');
  atlas.width = 2048;
  atlas.height = 1024;
  const ctx = atlas.getContext('2d');
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const paint = finish(0xffffff, 0.58, 0.03, { map, transparent: true, depthWrite: false });
  let u = 8,
    v = 8,
    row = 0;
  function print(face, x, y, z, w, h, W, H, draw, group = body) {
    if (u + W + 8 > atlas.width) {
      v += row + 16;
      u = 8;
      row = 0;
    }
    if (v + H + 8 > atlas.height) throw Error('Camera label atlas is too small');
    const left = u,
      top = v;
    const g = new T.PlaneGeometry(w, h);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (u + uv.getX(i) * W) / atlas.width, 1 - (v + (1 - uv.getY(i)) * H) / atlas.height);
    if (face === 'top') g.rotateX(-quarter).rotateY(Math.PI);
    if (face === 'back') g.rotateY(Math.PI);
    if (face === 'side') g.rotateY(quarter);
    add(g, paint, x, y, z, group);
    u += W + 16;
    row = Math.max(row, H);
    ctx.save();
    ctx.translate(left, top);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = ctx.strokeStyle = ink;
    draw(ctx, W, H);
    ctx.restore();
    map.needsUpdate = true;
  }
  function label(text, face, x, y, z, w, h, style = '600', color = ink) {
    print(face, x, y, z, w, h, Math.ceil(w * 11) + 24, 48, (c, W, H) => {
      c.fillStyle = color;
      c.font = style + ' 40px Arial, sans-serif';
      c.fillText(text, W / 2, H * 0.54, W - 4);
    });
  }

  // Each shoulder is cut from the same rounded contour. The lower chassis
  // flares slightly into a shallow handgrip below the front command dial.
  function chassis(m, low, high, bevel, inset = 0, grip = 0) {
    const width = 144 - 2 * inset,
      depth = 35.6 - 2 * inset,
      r = 8;
    const L = -8 - width / 2,
      R = L + width,
      F = -22.8 + depth / 2,
      B = F - depth;
    const s = new T.Shape();
    s.moveTo(L + r, -F - grip);
    s.bezierCurveTo(L + 17, -F - grip, L + 15, -F, L + 26, -F);
    s.lineTo(R - r, -F);
    s.quadraticCurveTo(R, -F, R, -F + r);
    s.lineTo(R, -B - r);
    s.quadraticCurveTo(R, -B, R - r, -B);
    s.lineTo(L + r, -B);
    s.quadraticCurveTo(L, -B, L, -B - r);
    s.lineTo(L, -F - grip + r);
    s.quadraticCurveTo(L, -F - grip, L + r, -F - grip);
    const g = new T.ExtrudeGeometry(s, {
      depth: high - low - 2 * bevel,
      curveSegments: 10,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
    });
    g.rotateX(-quarter);
    // Compute continuous side normals along the rounded ends, preserving
    // separate cap normals. Interleaved position/UV duplicates need welding.
    const p = g.getAttribute('position'),
      normals = g.getAttribute('normal');
    const sums = new Map();
    const keys = [];
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 1000)).join();
      if (!sums.has(k)) sums.set(k, new T.Vector3());
      const n = sums.get(k);
      n.x += normals.getX(i);
      n.y += normals.getY(i);
      n.z += normals.getZ(i);
      keys.push(k);
    }
    for (const n of sums.values()) n.normalize();
    for (let i = 0; i < p.count; i++) {
      const n = sums.get(keys[i]);
      normals.setXYZ(i, n.x, n.y, n.z);
    }
    add(g, m, 0, low + bevel, 0);
  }
  chassis(enamel, -39, -33, 0.84, 1.1, 3);
  chassis(dark, -33, -30.7, 0.22, 0.55, 3.2);
  chassis(leather, -30.7, 21, 0.48, 0.5, 3.8);
  chassis(polished, 21, 24.2, 0.38, 0.6, 2.6);
  chassis(enamel, 24.2, 38.5, 0.95, 1.72);
  chassis(dark, 24, 24.5, 0.1, 1.5);
  chassis(edge, 24.42, 24.65, 0.09, 1.02);
  chassis(polished, -33.18, -32.78, 0.12, 0.52, 3);
  // Threaded tripod socket, battery door, latch and bottom-plate screws.
  disc(dark, 0, -39, -20, 4, 0.16);
  disc(chrome, 0, -39.11, -20, 3.4, 0.14);
  disc(dark, 0, -39.21, -20, 2.6, 0.16);
  box(dark, -57, -39, -23, 36, 0.33, 26, 0.15);
  box(enamel, -57, -39.15, -23, 35, 0.25, 25, 0.12);
  box(edge, -49, -39.36, -24, 8, 0.26, 5, 0.13);
  for (const x of [-74, -34, 34, 55])
    for (const z of [-10, -35]) {
      disc(dark, x, -39, z, 1.2, 0.18);
      box(edge, x, -39.14, z, 1.4, 0.1, 0.24);
    }

  // Tapered mirror housing with a shallow bevel around the mount and a
  // separate lacquered ridge under the nameplate.
  function hood(m, levels) {
    const xyz = [];
    function vertices([y, hw, f, b, c]) {
      return [
        [-hw + c, y, f],
        [hw - c, y, f],
        [hw, y, f - c],
        [hw, y, b + c],
        [hw - c, y, b],
        [-hw + c, y, b],
        [-hw, y, b + c],
        [-hw, y, f - c],
      ];
    }
    const layers = levels.map(vertices);
    const face = (a, b, c) => xyz.push(...a, ...b, ...c);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      for (let k = 1; k < layers.length; k++) {
        const a = layers[k - 1],
          b = layers[k];
        face(a[i], a[j], b[j]);
        face(b[j], b[i], a[i]);
      }
      const first = layers[0],
        last = layers[layers.length - 1];
      face([0, first[0][1], -21], first[j], first[i]);
      face([0, last[0][1], -21], last[i], last[j]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((xyz.length / 3) * 2), 2));
    g.computeVertexNormals();
    add(g, m, 0, 0, 0);
  }
  hood(enamel, [
    [13, 29, -1.65, -13, 2],
    [36, 23, -1.65, -13, 1.7],
    [38.2, 22, -1.8, -13, 1.55],
  ]);
  hood(dark, [
    [38, 22, -1.8, -39, 1.6],
    [39.5, 21.8, -1.8, -39, 1.6],
  ]);
  hood(enamel, [
    [39.4, 21.8, -1.55, -40, 1.4],
    [46, 20.5, -2.4, -40, 1.6],
    [51.6, 16.4, -3.3, -40, 1.3],
  ]);
  hood(enamel, [
    [51.6, 16.4, -3.3, -40, 1.3],
    [60.4, 11, -16, -40, 1],
    [60.9, 10.5, -17, -40, 0.85],
  ]);
  trim(polished, [-20.4, 39.5, -1.53], [20.4, 39.5, -1.53], 0.22);
  trim(edge, [-15.05, 51.6, -3.3], [15.05, 51.6, -3.3], 0.11);
  // Inset leather cheeks follow the angled sides of the prism housing.
  for (const sign of [-1, 1]) {
    const g = new T.PlaneGeometry(25, 18, 1, 2);
    const p = g.getAttribute('position'),
      uv = g.getAttribute('uv');
    const rows = [
      [11.57, 59.7, -16.3],
      [16.51, 51.6, -5.6],
      [20.05, 46.8, -5.3],
    ];
    for (let i = 0; i < 6; i++) {
      const [x, y, f] = rows[Math.floor(i / 2)];
      const z = p.getX(i) * sign < 0 ? f : -38;
      p.setXYZ(i, sign * x, y, z);
      uv.setXY(i, z, y);
    }
    g.computeVertexNormals();
    add(g, leather, 0, 0, 0);
    for (let i = 0; i < 2; i++) {
      const [x, y, f] = rows[i],
        [x2, y2, f2] = rows[i + 1];
      trim(polished, [x * sign, y, f], [x2 * sign, y2, f2], 0.3);
    }
    const contour = [
      [20.4, 39.45, -1.55],
      [18.9, 46, -2.4],
      [15.1, 51.6, -3.3],
      [10, 60.4, -16],
    ];
    for (let i = 0; i < contour.length - 1; i++) {
      const [x, y, f] = contour[i],
        [x2, y2, f2] = contour[i + 1];
      trim(edge, [sign * x, y, f], [sign * x2, y2, f2], 0.14);
    }
  }
  // The nameplate tilts towards the sky by about 8°.
  print('front', 0, 44.8, -2, 29.5, 7, 320, 86, logotype);
  const badge = batches.get(body).get(paint).at(-1);
  badge.translate(0, -44.8, 2).rotateX(-0.136).translate(0, 44.8, -2);
  print('front', -39.6, 30.9, -5.66, 10.5, 5.9, 170, 92, (c) => {
    c.fill(new Path2D('M17 6H99L29 67H88L81 74H8L79 13H10ZM26 17H67L60 23H19ZM94 17H104L48 64H37Z'));
    c.fill(
      new Path2D(
        'M107 42L109 37H122Q128 17 145 17Q159 17 158 26Q156 35 150 30Q146 28 149 23Q137 18 132 37H146L144 42H131L122 74Q118 91 100 91Q91 90 92 83Q96 75 102 82L101 87Q109 89 113 75L121 42Z'
      )
    );
  });

  // Bayonet, blackened light trap and sensor. The latter is visible for a
  // moment as the lens lifts off the flange.
  disc(polished, 0, 0, -3.95, 34.5, 3.5, 'front');
  disc(edge, 0, 0, -2.1, 33, 1.3, 'front');
  disc(chrome, 0, 0, -0.78, 32.4, 1.55, 'front');
  disc(dark, 0, 0, 0.02, 27.5, 0.08, 'front');
  box(edge, 0, 0, 0.05, 37.2, 25, 0.18);
  box(glass, 0, 0, 0.16, 35.9, 23.9, 0.12);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8 + 0.15;
    const x = 30 * Math.cos(a),
      y = 30 * Math.sin(a);
    disc(dark, x, y, 0.06, 1.12, 0.15, 'front', body, 16);
    disc(edge, x, y, 0.16, 0.84, 0.09, 'front', body, 16);
    box(dark, x, y, 0.22, 1, 0.18, 0.07);
    box(dark, x, y, 0.22, 0.18, 1, 0.07);
  }
  function frontButton(x, y, z, r) {
    disc(dark, x, y, z, r + 0.8, 1.6, 'front');
    ring(edge, x, y, z + 0.81, r, 0.27);
    disc(polished, x, y, z + 0.99, r - 0.55, 0.85, 'front');
    ring(enamel, x, y, z + 1.37, r - 0.91, 0.34);
    disc(rubber, x, y, z + 1.49, r - 1.09, 0.16, 'front');
  }
  for (const x of [-18.7, 18.7]) {
    disc(dark, x, 34.3, -1.6, 1.53, 0.45, 'front');
    box(edge, x, 34.3, -1.34, 1.4, 0.23, 0.1);
  }
  frontButton(-40, -20, -4, 4.4);
  box(polished, 37, 0, -4, 14, 12.5, 4.7, 2.15);
  frontButton(42.3, 0, -2, 4.3);
  box(dark, 42.3, 0, -0.55, 0.65, 4.5, 0.3, 0.15);
  frontButton(40.6, 32, -5.85, 2.8);
  disc(glass, 40.6, 32, -4.45, 2.52, 0.8, 'front');
  disc(chrome, 0, 35.7, -1.54, 0.74, 0.45, 'front');
  for (const sign of [-1, 1]) {
    const x = -8 + sign * 71.6;
    box(edge, x, 32.2, -16, 1.6, 6.8, 4.2, 0.75);
    ring(chrome, x + sign * 3, 32.2, -16, 2.6, 0.86);
    box(chrome, x + sign * 0.62, 32.2, -16, 1.4, 6.1, 2.3, 0.56);
  }

  // Machine the knurl into the outer surface, instead of placing hundreds of
  // separate teeth. The alternating radii retain glints around the silhouette.
  function knurl(x, y, z, r, h, n, group = body) {
    const a = [];
    for (let i = 0; i < 2 * n; i++) {
      const p = (tau * i) / (2 * n),
        q = p + tau / (2 * n);
      const u = r - 0.23 * (i % 2),
        v = r - 0.23 * ((i + 1) % 2);
      const ax = u * Math.sin(p),
        az = u * Math.cos(p),
        bx = v * Math.sin(q),
        bz = v * Math.cos(q);
      a.push(ax, -h / 2, az, bx, -h / 2, bz, bx, h / 2, bz, ax, -h / 2, az, bx, h / 2, bz, ax, h / 2, az);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((a.length / 3) * 2), 2));
    g.computeVertexNormals();
    add(g, dial, x, y, z, group);
  }
  const controls = [
    {
      name: 'shutterDial',
      x: -32,
      z: -22,
      r: 12.2,
      y: 50.8,
      zero: 6,
      mark: Math.PI * 0.76,
      numbers: [
        8000,
        4000,
        2000,
        1000,
        500,
        250,
        125,
        60,
        30,
        15,
        8,
        4,
        2,
        1,
        2,
        4,
        'B',
        'T',
        'X',
        '1/3 STEP',
      ],
    },
    {
      name: 'isoDial',
      x: 36,
      z: -22,
      r: 12.3,
      y: 50.8,
      zero: 0,
      mark: quarter,
      numbers: [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 64000, 'C'],
    },
    {
      name: 'evDial',
      x: -67.4,
      z: -27.7,
      r: 8.9,
      y: 44.2,
      zero: 9,
      mark: -quarter,
      numbers: [
        '−3',
        '',
        '',
        '−2',
        '',
        '',
        '−1',
        '',
        '',
        0,
        '',
        '',
        '+1',
        '',
        '',
        '+2',
        '',
        '',
        '+3',
        'C',
      ],
    },
  ];
  for (const { name, x, z, r, y, zero, mark, numbers } of controls) {
    const ev = name === 'evDial',
      iso = name === 'isoDial';
    const part = new T.Group();
    part.name = name;
    part.position.set(x, y - 2, z);
    body.add(part);
    if (!ev) {
      disc(dark, x, 39, z, r - 0.3, 1.1);
      disc(polished, x, 41, z, r - 0.6, 3.3);
      disc(edge, x, 42.5, z, r - 0.05, 0.55);
      knurl(x, 44.45, z, r, 3.45, 112);
      disc(edge, x, 46.08, z, r - 0.18, 0.27);
      disc(dark, x, 46.45, z, r - 0.42, 0.61);
      box(polished, x + (iso ? 11 : -10), 41, z - 6, 8, 3.4, 4.7, 0.65, iso ? 0.55 : -0.55);
    } else {
      disc(dark, x, 39.45, z, r - 0.22, 1.8);
    }
    disc(polished, 0, -1.79, 0, r - 0.12, 0.38, 'top', part);
    knurl(0, -0.03, 0, r, 3.45, ev ? 72 : 104, part);
    disc(edge, 0, 1.7, 0, r - 0.08, 0.24, 'top', part);
    disc(dial, 0, 1.87, 0, r - 0.36, 0.26, 'top', part);
    if (!ev) {
      disc(dark, 0, 2.01, 0, 3, 0.13, 'top', part);
      disc(edge, 0, 2.36, 0, 2.52, 0.68, 'top', part);
      disc(enamel, 0, 2.73, 0, 2.13, 0.16, 'top', part);
    }
    // Seen from behind, positive Y rotation is counter-clockwise. Each
    // successive inscription is placed one step clockwise under the index.
    const mx = x - (r + 1.12) * Math.sin(mark),
      mz = z + (r + 1.12) * Math.cos(mark);
    box(chrome, mx, 38.56, mz, 0.62, 0.14, 1.95, 0, -mark);
    const size = ev ? 352 : 512;
    print(
      'top',
      0,
      2.06,
      0,
      2 * r,
      2 * r,
      size,
      size,
      (c, W) => {
        c.translate(W / 2, W / 2);
        const R = W / 2;
        numbers.forEach((value, i) => {
          c.save();
          c.rotate(mark + (tau * (i - zero)) / numbers.length);
          c.fillStyle =
            name === 'shutterDial' && i >= 13 && i <= 15
              ? '#f64733'
              : value === '1/3 STEP'
                ? '#69beff'
                : ink;
          if (ev) {
            if (value !== '') {
              c.font = 'bold 33px Arial, sans-serif';
              c.fillText(value, 0, -R * 0.7);
            } else c.fillRect(-3, -R * 0.82, 6, 15);
          } else {
            c.rotate(-quarter);
            c.textAlign = 'right';
            c.font = (iso ? 'bold 38px' : 'bold 35px') + ' Arial, sans-serif';
            c.fillText(value, 0.87 * R, 1, 0.52 * R);
            if (iso)
              for (const d of [-1, 1]) {
                c.save();
                c.rotate((d * tau) / 36);
                c.beginPath();
                c.arc(0.8 * R, 0, 3.4, 0, tau);
                c.fill();
                c.restore();
              }
          }
          c.restore();
        });
      },
      part
    );
  }
  // Power switch, threaded shutter release, record button, aperture LCD.
  disc(dark, -51.5, 38.85, -13.6, 7.65, 0.94);
  disc(dial, -51.5, 42.4, -13.6, 7.15, 6.2);
  ring(edge, -51.5, 45.45, -13.6, 6.72, 0.35, 'top');
  box(enamel, -47.7, 44.4, -19.5, 3, 2.55, 4.6, 0.52, -0.59);
  disc(polished, -51.5, 45.65, -13.6, 5.37, 0.92);
  ring(chrome, -51.5, 46.1, -13.6, 4.46, 0.24, 'top');
  disc(edge, -51.5, 46.58, -13.6, 4.17, 1.2);
  disc(dark, -51.5, 47.21, -13.6, 1.76, 0.18);
  ring(polished, -51.5, 47.32, -13.6, 1.75, 0.21, 'top');
  disc(dark, -66.8, 38.8, -12, 3.83, 0.77);
  disc(dial, -66.8, 39.6, -12, 3.35, 1.15);
  disc(red, -66.8, 40.25, -12, 1.45, 0.2);
  label('ON    OFF', 'top', -51.5, 38.6, -23.2, 12, 2.4);
  print('top', 53, 38.6, -23, 12, 22, 167, 320, (c, W, H) => {
    c.translate(W / 2, H / 2);
    ['M', 'A', 'S', 'P', 'AUTO'].forEach((value, i) => {
      const angle = (i - 2) * 0.277;
      c.save();
      c.translate(238 * (1 - Math.cos(angle)), 238 * Math.sin(angle));
      c.rotate(quarter - angle);
      c.fillStyle = value === 'AUTO' ? '#62e5ba' : ink;
      c.fillRect(-3, -28, 6, 13);
      c.font = 'bold 26px Arial, sans-serif';
      c.fillText(value, 0, 3);
      c.restore();
    });
  });
  box(dark, -51.5, 38.65, -30.8, 11.5, 0.56, 9, 0.25);
  box(glass, -51.5, 38.95, -30.8, 9.86, 0.23, 7.42, 0.09);
  // The LCD can change twice per comparison frame. Keep its tiny bitmap
  // independent so the large static print atlas never needs re-uploading.
  const lcd = document.createElement('canvas');
  lcd.width = 158;
  lcd.height = 110;
  const lcdMap = new T.CanvasTexture(lcd);
  lcdMap.colorSpace = T.SRGBColorSpace;
  const lcdMaterial = finish(0xffffff, 0.49, 0.09, { map: lcdMap });
  add(
    new T.PlaneGeometry(8.85, 6.5).rotateX(-quarter).rotateY(Math.PI),
    lcdMaterial,
    -51.5,
    39.13,
    -30.8
  );
  let aperture;
  body.userData.setAperture = (value) => {
    const newValue = Number(value).toFixed(1);
    if (newValue === aperture) return;
    aperture = newValue;
    const c = lcd.getContext('2d');
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillStyle = '#b3bdb4';
    c.fillRect(0, 0, lcd.width, lcd.height);
    c.fillStyle = '#171a16';
    c.font = 'bold 64px monospace';
    c.fillText('F' + aperture, lcd.width / 2, lcd.height * 0.56, lcd.width - 10);
    lcdMap.needsUpdate = true;
  };
  body.userData.setAperture(4);
  // Front/rear command wheels and shoulder microphone holes.
  for (const [x, y, z] of [
    [-58.5, 26.3, -1.24],
    [-59.5, 31.2, -43.2],
  ]) {
    const sign = z < -30 ? -1 : 1;
    box(dark, x, y, z - sign * 4.4, 17.5, 5.25, 3, 0.91);
    disc(polished, x, y, z - sign * 9.35, 9.04, 3.95);
    knurl(x, y, z - sign * 9.35, 9.28, 3.7, 70);
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 5; i++) disc(dark, sign * (26 + i * 2.1), 38.6, -8, 0.51, 0.14, 'top', body, 12);

  // Contact plate and stainless spring rails of the hot shoe.
  box(dark, 0, 61, -32, 23.8, 1.55, 21, 0.55);
  box(polished, 0, 61.87, -32, 20, 0.52, 17, 0.2);
  for (const s of [-1, 1]) {
    box(chrome, 10.26 * s, 62.63, -32, 1, 2.6, 18.9, 0.27);
    box(chrome, 8.47 * s, 63.69, -32, 4.54, 0.59, 18.9, 0.24);
    box(edge, 8.32 * s, 62.3, -32, 2.3, 0.52, 14.6, 0.23);
  }
  for (const [x, z, r] of [
    [0, -30, 1.81],
    [3, -36, 1.02],
    [-3, -36, 1.02],
    [0, -25, 0.74],
    [-3, -27, 1],
  ])
    disc(chrome, x, 62.23, z, r, 0.24);

  // Side port covers and the rear swivel hinge.
  box(dark, 63.86, -5, -22.8, 0.83, 55, 23, 0.4);
  box(rubber, 64.27, 11.7, -22.8, 0.7, 21, 22.4, 0.31);
  box(rubber, 64.27, -16, -22.8, 0.7, 33.4, 22.4, 0.31);
  for (const [text, y] of [
    ['CHG', 16.4],
    ['USB', 7.8],
    ['Ω', -6.8],
    ['HDMI', -16],
    ['MIC', -24.6],
  ])
    label(text, 'side', 64.67, y, -22.8, 10, 2.9, '500', '#b2b5ba');

  // Viewfinder rubber surround and recessed dioptre glass.
  box(polished, 0, 44.3, -40.2, 35, 28, 5, 2);
  box(enamel, 0, 44.3, -42.3, 33, 25.7, 2.5, 1.2);
  disc(dark, 0, 42.5, -43, 16, 4, 'front');
  disc(rubber, 0, 42.5, -45, 14.8, 3, 'front');
  ring(rubber, 0, 42.5, -46.5, 13, 2.47);
  ring(polished, 0, 42.5, -46.6, 10.4, 0.83);
  ring(edge, 0, 42.5, -47.1, 9.28, 0.17);
  disc(dark, 0, 42.5, -46.57, 10.3, 1, 'front');
  disc(glass, 0, 42.5, -47.09, 8.35, 0.16, 'front');
  print('back', 0, 42.5, -47.22, 16.65, 16.65, 144, 144, (c) => {
    const glow = c.createRadialGradient(48, 28, 0, 60, 35, 98);
    glow.addColorStop(0, '#5162779e');
    glow.addColorStop(0.35, '#292f5c83');
    glow.addColorStop(0.68, '#1914273b');
    glow.addColorStop(1, '#3146417a');
    c.beginPath();
    c.arc(72, 72, 72, 0, tau);
    c.clip();
    c.fillStyle = glow;
    c.fillRect(0, 0, 144, 144);
    c.strokeStyle = '#8badba55';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(72, 72, 65, 3.64, 4.86);
    c.stroke();
  });
  disc(edge, 19.35, 44, -37.3, 3.73, 3, 'side');
  box(glass, 0, 55.5, -48.7, 7.2, 3.4, 0.55, 0.25);
  // Folded monitor and rear controls.
  box(dark, 7.55, -7.45, -41.41, 97.3, 60, 5.6, 1.95);
  box(enamel, 7.55, -7.45, -43.3, 96.2, 59.22, 3, 1.42);
  box(polished, 7.55, -6.72, -44.81, 90, 55.6, 0.7, 0.32);
  box(glass, 7.55, -5.5, -45.2, 78.2, 51.9, 0.28, 0.12);
  print('back', 7.55, -5.5, -45.38, 78.2, 51.9, 270, 180, (c, W, H) => {
    const reflection = c.createLinearGradient(0, 0, 165, 235);
    reflection.addColorStop(0, '#50698043');
    reflection.addColorStop(0.34, '#29344534');
    reflection.addColorStop(0.35, '#23314625');
    reflection.addColorStop(0.42, '#2930420f');
    reflection.addColorStop(1, '#27204225');
    c.fillStyle = reflection;
    c.fillRect(0, 0, W, H);
  });
  label('Nikon', 'back', 7.55, -33.3, -45.23, 13, 3.3, 'italic 900');
  disc(enamel, 57.25, -7.85, -41.1, 2.9, 53.5);
  for (const y of [-30, 14]) {
    disc(dark, 57.25, y, -41.1, 3.05, 1.05);
    disc(edge, 57.25, y - 0.6, -41.1, 2.99, 0.18);
  }
  function button(x, y, r, text, size) {
    disc(dark, x, y, -40.82, r + 0.6, 1.42, 'front');
    disc(polished, x, y, -41.86, r, 1.32, 'front');
    ring(edge, x, y, -42.46, r - 0.39, 0.3);
    disc(enamel, x, y, -42.64, r - 0.69, 0.48, 'front');
    if (text) label(text, 'back', x, y, -42.95, 2 * r - 1, size);
  }
  button(49, 30, 3.88, '▷', 3.6);
  button(37, 30, 3.88, '', 0);
  print('back', 37, 30, -42.95, 3.1, 3.7, 42, 50, (c) => {
    c.lineWidth = 3.5;
    c.strokeRect(7, 13, 28, 33);
    c.fillRect(2, 6, 38, 4);
    c.fillRect(15, 0, 12, 4);
    for (const x of [14, 20, 26]) c.fillRect(x, 18, 2, 21);
  });
  button(-35, 30, 4.27, 'AE-L', 2.1);
  const thumb = new RoundedBoxGeometry(14, 25, 5, 2, 2.35);
  const pts = thumb.getAttribute('position');
  for (let i = 0; i < pts.count; i++)
    thumb.getAttribute('uv').setXY(i, pts.getX(i) + pts.getZ(i) * 0.4, pts.getY(i));
  add(thumb, leather, -69, 17, -41.5);
  button(-49, 18, 3.62, 'DISP', 1.71);
  button(-49, 7, 3.62, 'i', 3.3);
  button(-58, -6.14, 10.6, '', 0);
  ring(polished, -58, -6.14, -42.74, 9.37, 0.32);
  disc(polished, -58, -6.14, -42.85, 5.6, 0.8, 'front');
  disc(enamel, -58, -6.14, -43.37, 4.74, 0.74, 'front');
  ring(edge, -58, -6.14, -43.59, 4.35, 0.2);
  label('OK', 'back', -58, -6.14, -43.79, 5.8, 2.8);
  for (let i = 0; i < 4; i++) {
    const a = i * quarter;
    const arrow = new T.CylinderGeometry(1.04, 1.17, 0.29, 3).rotateX(quarter).rotateZ(-a + Math.PI);
    add(arrow, edge, -58 + Math.sin(a) * 7.47, -6.14 + Math.cos(a) * 7.47, -43);
  }
  disc(dark, -72, -27, -40.74, 1.24, 1.16, 'front');
  disc(glass, -72, -27, -41.38, 0.8, 0.56, 'front');
  button(-49, -22.4, 3.5, '+', 3.5);
  button(-49, -32, 3.5, '−', 3.8);
  button(-63.22, -22.4, 3.7, 'MENU', 1.65);
  button(-63.22, -32, 3.7, '?', 3.1);

  for (const [group, byMaterial] of batches) {
    for (const [material, geometries] of byMaterial) {
      const mesh = new T.Mesh(mergeGeometries(geometries), material);
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  batches.clear();
  return body;
}
