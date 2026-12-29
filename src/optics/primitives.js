// Dimensions in mm from the mount flange. The optical axis points along +Z.
// All geometry, engraving and reflections are generated here, with no image assets.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const TAU = 2 * PI;
const rad = (degrees) => (degrees * PI) / 180;
const satin = (color, metalness, roughness, extra) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

function geometry(positions, uv, indices) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Revolve an axial profile [z, radius, optional fluting depth]. The raised
// rubber grips have real silhouettes, even when viewed from the side.
function revolve(profile, teeth = 0, from = 0, arc = TAU) {
  const n = teeth ? teeth * 6 : Math.max(6, Math.ceil((112 * arc) / TAU));
  const positions = [],
    uv = [],
    indices = [];
  const rows = profile.length;
  const flute = [0, 0.05, 0.85, 1, 1, 0.83];
  for (let i = 0; i <= n; i++) {
    const a = from + (arc * i) / n;
    const x = -Math.sin(a),
      y = Math.cos(a);
    for (let j = 0; j < rows; j++) {
      const [z, radius, depth = 0] = profile[j];
      const r = radius + flute[i % 6] * depth;
      positions.push(x * r, y * r, z);
      uv.push(i / n, j / (rows - 1));
      if (i && j) {
        const k = i * rows + j;
        indices.push(k - rows - 1, k - 1, k, k - rows - 1, k, k - rows);
      }
    }
  }
  const g = geometry(positions, uv, indices);
  if (arc === TAU) {
    const normal = g.getAttribute('normal');
    const a = new THREE.Vector3(),
      b = new THREE.Vector3();
    for (let j = 0; j < rows; j++) {
      a.fromBufferAttribute(normal, j);
      b.fromBufferAttribute(normal, j + n * rows);
      a.add(b).normalize();
      normal.setXYZ(j, a.x, a.y, a.z);
      normal.setXYZ(j + n * rows, a.x, a.y, a.z);
    }
  }
  return g;
}

// Subtle, repeatable variation in the barrel's black powder coating.
function powderFinish() {
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed = 342163;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 122 + (seed >>> 28) * 0.75;
  }
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = noise();
    pixels[i + 1] = noise();
    pixels[i + 2] = pixels[i + 3] = 255;
  }
  const t = new THREE.DataTexture(pixels, 128, 128);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// The control ring uses a fine diamond-cut finish, with a periodic normal
// map so its pitch stays constant when viewed very close to the camera.
function knurl(radius, width) {
  const size = 64,
    pixels = new Uint8Array(size * size * 4);
  const h = (x, y) => Math.abs(Math.cos((x * PI) / size) * Math.cos((y * PI) / size));
  for (let i = 0; i < size * size; i++) {
    const x = i % size,
      y = Math.floor(i / size);
    const n = new THREE.Vector3(
      (h(x - 1, y) - h(x + 1, y)) * 11,
      (h(x, y - 1) - h(x, y + 1)) * 11,
      1
    ).normalize();
    pixels.set([(n.x + 1) * 127.5, (n.y + 1) * 127.5, (n.z + 1) * 127.5, 255], i * 4);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(Math.round((TAU * radius) / 1.05), Math.round(width / 1.05));
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return satin(0x222326, 0.37, 0.47, { normalMap: map });
}

// Fine rubber grooves are smaller than a pixel in distant views. Prefilter
// their brightness and slopes to prevent a moiré pattern on the long lens.
function flutedRubber() {
  const data = new Uint8Array(128 * 4),
    shade = new Uint8Array(128 * 4);
  for (let i = 0; i < 128; i++) {
    const x = i / 128;
    const valley = Math.exp(-Math.pow((x - 0.5) * 5.6, 2));
    const n = new THREE.Vector2((0.5 - x) * valley * 9, 1).normalize();
    const gray = 255 - 145 * valley;
    data.set([127.5 * (1 + n.x), 127, 127.5 * (1 + n.y), 255], i * 4);
    shade.set([gray, gray, gray, 255], i * 4);
  }
  function texture(bytes) {
    const t = new THREE.DataTexture(bytes, 128, 1);
    t.wrapS = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  return satin(0x1b1c1f, 0.04, 0.57, { map: texture(shade), normalMap: texture(data) });
}

// One atlas for the white ink, metallic lettering, switches and rim markings.
// Glyphs follow their underlying cylindrical, conical or flat surfaces.
function engravings() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const ink = satin(0xffffff, 0.08, 0.48, {
    map,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.045,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  let left = 4,
    top = 4,
    row = 0;
  return function print(batch, r, z, angle, width, height, label, options = {}) {
    const {
      front = false,
      sideways = false,
      slope = 0,
      font = '500',
      fill = '#edece9',
      tracking = 0,
    } = options;
    const scale = Math.min(10, Math.floor(1000 / width));
    const w = Math.ceil(width * scale),
      h = Math.ceil(height * scale);
    if (left + w + 4 > 1024) {
      left = 4;
      top += row + 6;
      row = 0;
    }
    ctx.save();
    ctx.translate(left + w * 0.5, top + h * 0.5);
    if (options.flip) ctx.rotate(PI);
    ctx.fillStyle = fill;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = font + ' ' + h * 0.84 + 'px Arial, sans-serif';
    if (tracking) ctx.letterSpacing = tracking * scale + 'px';
    if (typeof label === 'function') label(ctx, w, h);
    else ctx.fillText(label, 0, h * 0.045, w * 0.97);
    ctx.restore();
    const nx = Math.max(2, Math.ceil(width / 1.1));
    const ny = sideways ? Math.ceil(height) : 1;
    const positions = [],
      uv = [],
      indices = [];
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= ny; j++) {
        const u = i / nx,
          v = j / ny;
        const x = (u - 0.5) * width,
          y = (v - 0.5) * height;
        const a = angle + (front ? -x : sideways ? y : x) / r;
        const radius = r + (front ? y : slope * y);
        positions.push(-Math.sin(a) * radius, Math.cos(a) * radius, z + (front ? 0 : sideways ? -x : y));
        uv.push((left + w * u) / 1024, 1 - (top + h * (1 - v)) / 1024);
        if (i && j) {
          const k = i * (ny + 1) + j;
          indices.push(k - ny - 2, k - 1, k, k - ny - 2, k, k - ny - 1);
        }
      }
    }
    batch(ink, geometry(positions, uv, indices));
    left += w + 6;
    row = Math.max(row, h);
  };
}

// The glass is opaque at the back of the optical stack. Retain physically
// shaded studio reflections on its curved surface, then model parallax of
// the entrance pupil, internal baffles and tinted reflections between elements.
function coatedGlass(radius, tint, pupil) {
  const glass = satin(0x1a2226, 0.9, 0.16);
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.lensRadius = { value: radius };
    shader.uniforms.coating = { value: new THREE.Color(tint) };
    shader.uniforms.stopRadius = { value: pupil };
    shader.vertexShader =
      `
      varying vec2 lensPosition;
      varying vec3 lensDirection;
      uniform float lensRadius;
    ` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      lensPosition = position.xy / lensRadius;
      vec3 eye = isOrthographic ? vec3(0., 0., 1.) : -mvPosition.xyz;
      lensDirection = (vec4(eye, 0.) * modelViewMatrix).xyz;
    `
      );
    shader.fragmentShader =
      `
      varying vec2 lensPosition;
      varying vec3 lensDirection;
      uniform vec3 coating;
      uniform float stopRadius;
      float feather(vec2 p, vec2 size) {
        vec2 q = p / size;
        return exp(-dot(q, q));
      }
      float glint(vec2 p, vec2 dims, float feathering) {
        vec2 d = abs(p) - dims;
        return 1.0 - smoothstep(-feathering, feathering, max(d.x, d.y));
      }
      float ridge(float r, float at, float width) {
        return 1. - smoothstep(0., width, abs(r - at));
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p = lensPosition;
      vec3 eye = normalize(lensDirection);
      float r = length(p);
      float h = length(p + eye.xy * .37);
      float border = smoothstep(.7, 1., r);
      float iris = smoothstep(stopRadius - .008, stopRadius + .008, h);
      float rims = ridge(h, stopRadius, .013) + .6*ridge(h, stopRadius+.026, .009)
                 + .5*ridge(h, .68, .017) + .45*ridge(r, .95, .009);
      float grooves = .5 + .5 * sin(h * 280.);
      float micro = grooves * (1. - smoothstep(.003, .02, fwidth(h)));
      vec3 stack = vec3(.0017, .0021, .003);
      stack += iris * (.8 + .3 * micro) * vec3(.0065, .0075, .0085);
      stack += (.05 * coating + vec3(.017)) * rims * (.4 + .5 * abs(p.y));
      vec2 q = p - .48 * eye.xy;
      q = mat2(.93, .367, -.367, .93) * q;
      vec2 ghost = p + .24 * eye.xy;
      vec3 sheen = coating * .37 * feather(q - vec2(-.18,.61), vec2(.71, .32));
      sheen += vec3(.15,.061,.021) * feather(ghost-vec2(.33,-.33), vec2(.43,.16));
      sheen += vec3(.023,.028,.061) * feather(q-vec2(.62,0.), vec2(.16,.96));
      sheen += vec3(.031,.06,.036) * feather(ghost+vec2(.19,.09), vec2(.31,.23));
      sheen *= .5 + .5 * smoothstep(stopRadius-.12,stopRadius+.05,h);
      vec2 box = q + vec2(.26,-.56);
      box.y += box.x * box.x * .25;
      sheen += (.3 * coating + .09) * glint(box, vec2(.25,.053), .037);
      sheen += (.17 * coating + .047) * glint(box + vec2(.0,.12), vec2(.23,.022), .019);
      sheen += vec3(.24,.26,.18) * glint(ghost + vec2(.16,-.19), vec2(.052,.033), .012);
      sheen += vec3(.12,.16,.1) * glint(ghost + vec2(.16,-.135),vec2(.043,.008),.008);
      sheen += vec3(.12,.27,.31) * feather(ghost-vec2(.09,.055),vec2(.022,.019));
      sheen += vec3(.052,.008,.033) * feather(ghost+vec2(.022,.065),vec2(.046,.023));
      sheen += vec3(.019,.005,.042) * ridge(length(ghost),.39,.03);
      sheen += vec3(.042,.035,.024) * ridge(length(q),.78,.016) * smoothstep(.2,.8,q.y);
      outgoingLight = mix(stack + sheen, stack * .75, border * .79)
                    + min(outgoingLight, vec3(.55)) * (.47 - .26 * border);
      #include <opaque_fragment>
    `
      );
  };
  glass.customProgramCacheKey = () => 'zf-lens-coating';
  return glass;
}

function assembly(name, parent) {
  const group = new THREE.Group();
  group.name = name;
  if (parent) parent.add(group);
  const byMaterial = new Map();
  function add(material, g) {
    if (!byMaterial.has(material)) byMaterial.set(material, []);
    if (!g.index) {
      const n = g.attributes.position.count;
      g.setIndex(Array.from({ length: n }, (_, i) => i));
    }
    byMaterial.get(material).push(g);
  }
  add.group = group;
  add.finish = () => {
    for (const [material, parts] of byMaterial) {
      const g = parts.length === 1 ? parts[0] : mergeGeometries(parts);
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = !material.map;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    byMaterial.clear();
  };
  return add;
}

export {
  PI,
  TAU,
  rad,
  satin,
  revolve,
  powderFinish,
  knurl,
  flutedRubber,
  engravings,
  coatedGlass,
  assembly,
};
