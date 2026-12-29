import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = 2 * Math.PI;
const quarter = Math.PI / 2;

// Tileable cellular height field. Soft ridges, slight distortion and grain give
// the vulcanite its pebbled appearance even when the camera is turned to the light.
export function leatherFinish(width, height) {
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
    m.repeat.set(1 / width, 1 / height);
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

// The older nameplate is nearly upright. Newer bodies use a more pronounced slant.
export function logotype(c, shear, inset) {
  c.save();
  c.transform(1, 0, shear, 1, inset, 0);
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

export const finish = (color, roughness, metalness = 0, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
export const ink = '#f5f4f0';

export function bodyParts(body, dial) {
  // Combine all static parts by material. Leave the dials articulated.
  const batches = new Map();
  function add(geometry, material, x, y, z, group = body) {
    if (!batches.has(group)) batches.set(group, new Map());
    const bucket = batches.get(group);
    if (!bucket.has(material)) bucket.set(material, []);
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    bucket.get(material).push(g);
    return g;
  }
  function box(m, x, y, z, w, h, d, r = 0, ry = 0, group = body) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    return add(g.rotateY(ry), m, x, y, z, group);
  }
  const axis = (g, dir) =>
    dir === 'front' ? g.rotateX(quarter) : dir === 'side' ? g.rotateZ(-quarter) : g;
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
    const label = add(g, paint, x, y, z, group);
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
    return label;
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

  function assemble() {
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
  return { batches, add, box, axis, print, knurl, assemble };
}
