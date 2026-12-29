import * as T from 'three';
import { createBody } from './body.js';
import { createZ5II } from './bodies/z5ii.js';
import { createMount } from './gear/mount.js';
import { apertureAt } from './gear/registry.js';
import { vertexShader, fragmentShader } from './finish.js';
import { catalog, kitAt, kitOnBody, lenses, kitIndex, focalAt, state as s, dials } from './catalog.js';
import { bodies } from './gear/bodies.js';

const rad = T.MathUtils.degToRad;
const unit = (yaw, pitch) => new T.Vector3().setFromSphericalCoords(1, rad(90 - pitch), rad(yaw));
const point = (...coords) => new T.Vector3(...coords);

// A small HDR sphere of softboxes. Their reflections give the metal edges
// and the glass something to reflect, without fetching an environment map.
function softboxes(renderer) {
  const w = 768,
    h = 384,
    data = new Float32Array(w * h * 4);
  const sources = [
    [-65, 45, 31, 19, 5.5],
    [27, 61, 55, 10, 4.6],
    [69, 10, 7, 43, 4.6],
    [-112, 9, 6, 34, 4],
    [159, 32, 36, 16, 7],
    [110, 1, 3, 47, 3],
    [0, -49, 110, 9, 0.78],
    [-27, 7, 13, 26, 1.25],
    [7, 20, 2.5, 24, 2.5],
    [-161, 2, 6, 26, 2.3],
  ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x / w - 0.5) * 360,
        v = (y / h - 0.5) * 180;
      let l = 0.052 + 0.12 * Math.max(0, v / 90);
      for (const [a, b, rx, ry, brightness] of sources) {
        const f = Math.max(Math.abs((((u - a + 540) % 360) - 180) / rx), Math.abs((v - b) / ry));
        l += brightness * Math.min(1, Math.max(0, (1.06 - f) * 8));
      }
      const i = (y * w + x) * 4;
      data[i] = l * 0.97;
      data[i + 1] = l;
      data[i + 2] = l * 1.05;
      data[i + 3] = 1;
    }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  const pmrem = new T.PMREMGenerator(renderer);
  const room = pmrem.fromEquirectangular(map);
  map.dispose();
  pmrem.dispose();
  return room.texture;
}

function barrelPoints(points, start, end, diameter) {
  const radius = diameter / 2;
  for (const z of [start, end])
    for (let j = 0; j < 24; j++) {
      points.push(point(Math.cos((j * Math.PI) / 12) * radius, Math.sin((j * Math.PI) / 12) * radius, z));
    }
}
function hull(kit, len, thumbnail = false) {
  const points = [];
  if (!thumbnail) {
    const { left, width, height, bottom, shoulder, rear, eyecup, gripWidth, depth } = kit.body;
    for (const x of [left, left + width])
      for (const y of [bottom, shoulder]) for (const z of [rear, -5]) points.push(point(x, y, z));
    for (const x of [-21, 21]) for (const z of [eyecup, 0]) points.push(point(x, bottom + height, z));
    if (gripWidth)
      for (const x of [left, left + gripWidth])
        for (const y of [bottom, shoulder]) points.push(point(x, y, rear + depth));
    if (kit.adapter) barrelPoints(points, 0, kit.offset, kit.adapter.diameter);
  }
  barrelPoints(points, thumbnail ? 0 : kit.offset, len, kit.lens.diameter);
  const foot = thumbnail ? kit.lens.foot : kit.foot;
  if (foot)
    for (const x of [-foot.width / 2, foot.width / 2])
      for (const z of [foot.start, foot.end]) points.push(point(x, foot.bottom, z));
  return points;
}

export function makeStudio(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, 1, 2, 6500),
    mirror = camera.clone();
  scene.environment = softboxes(renderer);
  const mount = createMount();
  scene.add(mount.group);
  const factories = { zf: createBody, z5ii: createZ5II };
  const models = new Map();
  let body, parts;
  function selectBody(spec) {
    if (!models.has(spec.id)) {
      const model = factories[spec.id]();
      const controls = Object.fromEntries(spec.dials.map((key) => [key, model.getObjectByName(key)]));
      models.set(spec.id, { model, controls });
      scene.add(model);
    }
    const { model, controls } = models.get(spec.id);
    if (body === model) return;
    if (body) body.visible = false;
    body = model;
    body.visible = true;
    parts = controls;
  }
  const key = new T.DirectionalLight(),
    rim = key.clone(),
    fill = key.clone(),
    bounce = key.clone();
  scene.add(key, rim, fill, bounce);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00025;
  key.shadow.normalBias = 0.28;
  Object.assign(key.shadow.camera, {
    near: 5,
    far: 1200,
    left: -220,
    right: 220,
    top: 220,
    bottom: -220,
  });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key.target);
  const dense =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  const gl = renderer.getContext();
  const sampleCounts = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    dense ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES
  );
  const samples = Math.max(0, ...Array.from(sampleCounts).filter((n) => n <= 4));
  function target(samples = 0, blur = false) {
    return new T.WebGLRenderTarget(1, 1, {
      type: dense ? T.HalfFloatType : T.UnsignedByteType,
      samples,
      generateMipmaps: blur,
      minFilter: blur ? T.LinearMipmapLinearFilter : T.LinearFilter,
    });
  }
  const mainA = target(samples),
    mainB = target(samples),
    mirrorMap = target(0, true);
  const uniforms = {};
  for (const [k, v] of Object.entries({
    mainA: mainA.texture,
    mainB: mainB.texture,
    mirrorMap: mirrorMap.texture,
    unproject: new T.Matrix4(),
    eye: camera.position,
    tableCenter: new T.Vector2(),
    tableY: 0,
    bodyA: new T.Vector4(),
    bodyB: new T.Vector4(),
    reach: 0,
    radius: 0,
    split: 0.5,
    level: 1,
    aspect: 1,
    scaleImage: 1,
    reflection: 1,
    compare: false,
    difference: false,
    foot: new T.Vector3(),
    ring: new T.Vector2(),
    thumbnail: false,
    preset: 0,
  }))
    uniforms[k] = { value: v };
  const post = new T.Scene(),
    screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
      })
    )
  );
  const set = (k, v) => {
    uniforms[k].value = v;
  };
  const raycaster = new T.Raycaster();
  let width = 1,
    height = 1,
    ratio = 1;
  let lengths = catalog.map((l) => l.length);
  function lamps(thumb = false, reach = 0) {
    const preset = thumb ? 0 : s.scene;
    const tint = [0xf9fcff, 0xebf5ff, 0xffe8c9, 0xffc285][preset];
    const edge = [0xbad6ff, 0x7abfff, 0xffeacd, 0xff7545][preset];
    const yaw = thumb ? -52 : s.yaw;
    const d = unit(yaw, 0);
    key.position.copy(unit(yaw + (thumb ? -46 : s.azimuth), thumb ? 48 : s.altitude));
    key.target.position.set(0, 0, Math.max(0, reach * 0.5 - 23));
    const span = Math.max(220, reach * 0.5 + 90);
    if (key.shadow.camera.right !== span) {
      Object.assign(key.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
        far: 2 * span + 1200,
      });
      key.shadow.camera.updateProjectionMatrix();
    }
    key.position.multiplyScalar(Math.max(560, span + 250)).add(key.target.position);
    key.color.set(tint);
    key.intensity = thumb ? 4.4 : (3.25 * s.power) / 100;
    rim.position.copy(unit(yaw + 142, 36));
    rim.intensity = preset === 1 ? 6 : 4.1;
    rim.color.set(edge);
    fill.position.copy(unit(yaw + 63, 12));
    fill.intensity = thumb ? 2.5 : 0.73;
    fill.color.set(tint);
    bounce.position.set(d.x, -0.75, d.z);
    bounce.intensity = 0.32;
    bounce.color.set(edge);
    scene.environmentIntensity = thumb ? 1.5 : [0.66, 0.57, 0.93, 0.62][preset];
    scene.environmentRotation.y = rad(yaw) * 0.75 + 0.7;
    renderer.toneMappingExposure = thumb ? 1.3 : Math.pow(2, s.exposure);
  }

  function alignCamera(subjects, len, aspect, sheet) {
    const aim = point(-4, 3, len * 0.5 - 23);
    const axis = Math.max(
      Math.abs(Math.cos(rad(s.yaw * 2)) * Math.cos(rad(s.pitch))),
      Math.abs(Math.sin(rad(s.pitch)))
    );
    const dist = (469 + len * 1.15) * (1 + Math.pow(axis, 12) * 2.8);
    camera.position.copy(unit(s.yaw, s.pitch).multiplyScalar(dist).add(aim));
    // Keep the depth range tight for the thin printed layers on the dials.
    camera.near = Math.max(30, dist - Math.max(440, len * 0.5 + 180));
    camera.far = dist + Math.max(520, len * 0.5 + 250);
    camera.aspect = aspect;
    camera.zoom = 1;
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const limits = new T.Box3();
    for (const { kit, length } of subjects)
      for (const v of hull(kit, length)) limits.expandByPoint(v.project(camera));
    const range = limits.getSize(point()),
      middle = limits.getCenter(point());
    const mobile = !sheet && (width < 670 || matchMedia('(max-width:900px)').matches);
    const maxW = sheet ? 1.82 : mobile ? 1.76 : 1.49;
    const maxH = sheet ? 1.67 : mobile ? 1.035 : 1.14;
    camera.zoom = Math.min(maxW / range.x, maxH / range.y) * s.zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = middle.x * camera.zoom - 2 * s.x;
    camera.projectionMatrix.elements[9] = middle.y * camera.zoom + 2 * s.y + (mobile ? -0.04 : 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    uniforms.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    const floor = sheet ? kitAt().bottom : Math.min(...subjects.map(({ kit }) => kit.bottom));
    set('tableY', floor);
    set('scaleImage', s.zoom);
    const center = point(0, floor, aim.z).project(camera);
    uniforms.tableCenter.value.set(center.x * 0.5 + 0.5, center.y * 0.5 + 0.5);
    mirror.copy(camera);
    mirror.position.y = 2 * floor - camera.position.y;
    mirror.lookAt(aim.x, 2 * floor - aim.y, aim.z);
    mirror.projectionMatrix.elements[9] *= -1;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  }
  function show(slot) {
    const kit = kitAt(slot);
    const mm = focalAt(s[slot]);
    selectBody(kit.body);
    mount.show(kit, mm);
    body.userData.setAperture?.(kit.lens.contacts === false ? null : apertureAt(kit.lens, mm));
  }
  function renderInto(dest, cam) {
    renderer.setRenderTarget(dest);
    renderer.render(scene, cam);
  }
  function finish() {
    renderer.setRenderTarget(null);
    renderer.render(post, screen);
  }
  // Reuse the renderer to make the selector images from the actual models.
  function miniatures() {
    const pictures = [];
    const cam = new T.PerspectiveCamera(21, 1.39, 1, 3000);
    renderer.setSize(300, 216, false);
    mainA.setSize(300, 216);
    lamps(true);
    set('thumbnail', true);
    for (const lens of lenses) {
      const kit = catalog[kitIndex(lens.id)];
      const len = mount.show(kit, lens.stops[0], false);
      const mid = point(0, 0, len / 2);
      const dist = 2 * (len + lens.diameter);
      cam.near = dist * 0.25;
      cam.far = dist * 2;
      cam.position.copy(unit(52, 17).multiplyScalar(dist).add(mid));
      cam.lookAt(mid);
      cam.rotateZ(-0.14);
      cam.zoom = 1;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const bounds = new T.Box3();
      for (const v of hull(kit, len, true)) bounds.expandByPoint(v.project(cam));
      const size = bounds.getSize(point()),
        center = bounds.getCenter(point());
      cam.zoom = 1.92 / Math.max(size.x, size.y);
      cam.updateProjectionMatrix();
      cam.projectionMatrix.elements[8] = center.x * cam.zoom;
      cam.projectionMatrix.elements[9] = center.y * cam.zoom;
      renderInto(mainA, cam);
      finish();
      pictures.push(canvas.toDataURL());
    }
    set('thumbnail', false);
    return pictures;
  }
  const mini = miniatures();
  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2800000 / (width * height)));
  }
  function paint(factor = ratio, interactive = false, lineup = null) {
    const compare = s.mode === 'compare',
      slots = compare ? ['a', 'b'] : ['a'];
    const w = Math.round(width * factor),
      h = Math.round(height * factor);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    // Bound the size of multisample attachments on high-DPI displays.
    const msaa = interactive || w * h * slots.length > 4200000 ? 0 : samples;
    if (mainA.samples !== msaa) {
      mainA.dispose();
      mainB.dispose();
    }
    mainA.samples = msaa;
    mainA.setSize(w, h);
    if (compare) {
      mainB.samples = msaa;
      mainB.setSize(w, h);
    } else if (mainB.width > 1) mainB.setSize(1, 1);
    for (const slot of slots) {
      const i = s[slot];
      const { left, width, bottom, gripWidth } = kitAt(slot).body;
      uniforms[slot === 'a' ? 'bodyA' : 'bodyB'].value.set(left, width, bottom, gripWidth ?? 0);
      lengths[i] = mount.show(catalog[i], focalAt(i));
    }
    const len = Math.max(...slots.map((slot) => lengths[s[slot]]));
    const kit = kitAt(compare && lengths[s.b] > lengths[s.a] ? 'b' : 'a');
    set('reach', len);
    set('radius', kit.lens.diameter / 2);
    const f = kit.foot;
    if (f) uniforms.foot.value.set((f.start + f.end) / 2, f.width / 2, (f.end - f.start) / 2);
    else uniforms.foot.value.set(0, 0, 0);
    uniforms.ring.value.set(kit.offset, (kit.adapter?.diameter ?? 0) / 2);
    set('aspect', width / height);
    set('preset', s.scene);
    set('level', Math.pow(2, s.exposure * 0.32));
    set('compare', compare);
    set('split', s.split);
    set('difference', s.outline);
    set('reflection', s.reflect / 100);
    const subjects = lineup ?? slots.map((slot) => ({ kit: kitAt(slot), length: lengths[s[slot]] }));
    const span = Math.max(...subjects.map((subject) => subject.length));
    alignCamera(subjects, span, width / height, !!lineup);
    lamps(false, span);
    show('a');
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    if (!compare && s.reflect > 0 && s.pitch < 75 && s.pitch > -10) {
      mirrorMap.setSize(Math.ceil(w * 0.53), Math.ceil(h * 0.53));
      renderInto(mirrorMap, mirror);
    } else set('reflection', 0);
    renderInto(mainA, camera);
    if (compare) {
      show('b');
      renderer.shadowMap.needsUpdate = true;
      renderInto(mainB, camera);
      show('a');
    }
    finish();
  }
  function dialAt(x, y) {
    if (s.pitch < 32) return null;
    raycaster.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera);
    const ray = raycaster.ray;
    for (const [name, part] of Object.entries(parts)) {
      const center = part.position.clone();
      if (name !== 'modeDial') center.y += 2;
      const reach = (center.y - ray.origin.y) / ray.direction.y;
      if (reach < 0) continue;
      const radius = name === 'evDial' ? 8.9 : name === 'modeDial' ? 12 : 12.3;
      const p = project(center.toArray());
      const a = project(
        center
          .clone()
          .addScaledVector(unit(s.yaw + 90, 0), radius)
          .toArray()
      );
      const px = Math.hypot(a[0] - p[0], a[1] - p[1]);
      const worldDistance = ray.at(reach, point()).distanceTo(center);
      if (
        worldDistance <= radius * 1.06 ||
        Math.hypot(x * width - p[0], y * height - p[1]) < Math.min(px * 1.25, 16)
      ) {
        return { name, x: p[0], y: p[1], radius: px };
      }
    }
    return null;
  }
  function hit(x, y) {
    raycaster.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera);
    const hit = raycaster.intersectObjects([body, ...mount.visibleParts()], true)[0];
    if (!hit) return null;

    const n = hit.face.normal
      .clone()
      .applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld));
    const reflected = raycaster.ray.direction.clone().reflect(n);
    const az = (Math.atan2(reflected.x, reflected.z) * 180) / Math.PI - s.yaw;
    return {
      azimuth: Math.round(T.MathUtils.euclideanModulo(az + 180, 360) - 180),
      altitude: Math.round((Math.asin(reflected.y) * 180) / Math.PI),
    };
  }
  function project(pt) {
    const a = point(...pt).project(camera);
    return [(a.x * 0.5 + 0.5) * width, (0.5 - a.y * 0.5) * height];
  }
  function adjustDial(id, n) {
    if (parts[id]) parts[id].rotation.y = (n * Math.PI * 2) / dials[id].values.length;
  }
  function compareLine() {
    set('split', s.split);
    set('difference', s.outline);
    finish();
  }
  const previewCache = new Map();
  function previews() {
    const id = s.body.a;
    if (previewCache.has(id)) return previewCache.get(id);
    const pictures = [];
    const keep = { ...s };
    Object.assign(s, { mode: 'studio', a: 0, yaw: -34, pitch: 13, zoom: 1.19, x: 0, y: 0, exposure: 0 });
    width = 272;
    height = 164;
    paint(1, true);
    for (let i = 0; i < 4; i++) {
      set('preset', i);
      finish();
      pictures.push(canvas.toDataURL());
    }
    Object.assign(s, keep);
    previewCache.set(id, pictures);
    resize();
    return pictures;
  }
  // Use one projection and one set of lights for every option, including
  // any adapter. This keeps the body the same size in all six pictures.
  function lineup(indices, yaw, pitch) {
    const keep = { ...s };
    const result = [];
    try {
      Object.assign(s, {
        mode: 'fit',
        yaw,
        pitch,
        zoom: 1,
        x: 0,
        y: 0,
        scene: 0,
        exposure: 0,
        power: 110,
        azimuth: -45,
        altitude: 42,
        reflect: 64,
      });
      width = 800;
      height = 520;
      // A body switch must not change the apparent size of a shared lens.
      // Frame the combined silhouette, with the displayed body's own floor.
      const subjects = indices.flatMap((index) => {
        const kit = kitAt('a', index);
        const length = mount.show(kit, focalAt(index));
        return Object.keys(bodies).map((id) => ({ kit: kitOnBody(id, index), length }));
      });
      for (const index of indices) {
        s.a = index;
        paint(1, false, subjects);
        result.push({ index, image: canvas.toDataURL('image/png') });
      }
    } finally {
      Object.assign(s, keep);
      resize();
      paint();
    }
    return result;
  }
  function photo() {
    paint(2048 / Math.max(width, height));
    const image = canvas.toDataURL('image/png');
    paint();
    return image;
  }
  resize();
  return {
    mini,
    previews,
    lineup,
    compareLine,
    paint,
    hit,
    dialAt,
    project,
    resize,
    adjustDial,
    photo,
    lengths,
    draw: (fast) => paint(fast ? Math.min(ratio * 0.75, 1) : ratio, fast),
  };
}
