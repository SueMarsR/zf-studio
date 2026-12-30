import { makeStudio } from './stage.js';
import {
  state as s,
  catalog,
  kitAt,
  shelfFor,
  shelves,
  nikonPrimes,
  lineupOnOpen,
  lenses,
  kitIndex,
  chosenKit,
  views,
  dials,
} from './catalog.js';
import {
  installedName,
  lineupCards,
  bodySwitch,
  bodyOptions,
  fitPanel,
  comparePanel,
  studioPanel,
} from './controls.js';
import { icon } from './icons.js';
import { setupFavorites } from './favorites.js';
import { bodies } from './gear/bodies.js';

const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const stage = $('#stage'),
  canvas = $('#render'),
  panel = $('#panel'),
  divider = $('#divider');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dialMark = $('#dialMark');
const lightDefault = {
  azimuth: s.azimuth,
  altitude: s.altitude,
  power: s.power,
  exposure: s.exposure,
  reflect: s.reflect,
};
const beginning = Object.fromEntries(Object.entries(dials).map(([k, d]) => [k, d.index]));
all('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
$('#viewList').innerHTML = views.map(([name], i) => `<button data-view="${i}">${name}</button>`).join('');
let studio,
  refreshFavorites,
  timer,
  request = 0,
  animation = null,
  last = 0,
  fastUntil = 0,
  quick = false,
  refine = 0;
function say(msg) {
  $('#toast').textContent = msg;
  $('#toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#toast').hidden = true), 1900);
}
function pressed(el, active) {
  el.classList.toggle('active', active);
  el.setAttribute('aria-pressed', String(active));
}
function refreshView() {
  dialMark.hidden = true;
  all('[data-view]').forEach((el) => pressed(el, +el.dataset.view === s.view));
  pressed($('#spin'), s.rotate);
  $('#zoomValue').textContent = Math.round(s.zoom * 100) + '%';
  $('#hint').textContent = s.lightsPick
    ? '点选表面设置高光'
    : s.view === 3 && s.mode === 'fit'
      ? '拖动拨盘调整档位    ·    双击复位'
      : s.mode === 'compare'
        ? '拖动分界线对比    ·    双击复位'
        : (s.tool === 'move' ? '拖动平移' : '拖动旋转') + '    ·    滚轮缩放    ·    双击复位';
}
function refresh() {
  const compare = s.mode === 'compare',
    lights = s.mode === 'studio';
  all('[data-mode]').forEach((el) => pressed(el, el.dataset.mode === s.mode));
  stage.classList.toggle('comparing', compare);
  stage.classList.toggle('light', s.scene === 2);
  stage.classList.toggle('warm', s.scene === 3);
  const { body, lens, adapter } = kitAt();
  s.shelf[shelfFor(lens)] = lens;
  $('#bodyPicker').value = body.id;
  $('.cameraName h1').innerHTML = body.id === 'zf' ? 'Nikon Z<span class="italic">f</span>' : body.name;
  $('#installed').textContent = installedName(s.a);
  $('.intro').hidden = compare;
  $('.compareHeader').hidden = divider.hidden = !compare;
  for (const id of ['a', 'b']) {
    const kit = kitAt(id),
      tag = id.toUpperCase();
    const label = $('#label' + tag);
    label.innerHTML = `<span class="badge ${id}">${tag}</span><span class="kitLabel"><span></span></span>`;
    const content = label.querySelector('.kitLabel');
    content.firstChild.textContent = kit.body.name;
    const glass = document.createElement('small');
    glass.textContent = kit.lens.label;
    content.append(glass);
    if (kit.adapter) {
      const ring = document.createElement('small');
      ring.textContent = kit.adapter.name;
      content.append(ring);
    }
  }
  $('#measure').hidden = compare || lights;
  pressed($('#measure'), s.measure);
  $('#gridButton').hidden = !lights;
  pressed($('#gridButton'), s.grid);
  $('#grid').hidden = !s.grid || !lights;
  $('#tools').hidden = !lights;
  all('[data-tool]').forEach((el) => pressed(el, el.dataset.tool === s.tool));
  canvas.classList.toggle('move', s.tool === 'move');
  canvas.classList.toggle('pick', s.lightsPick);
  divider.style.left = 100 * s.split + '%';
  refreshView();
}
function renderPanel() {
  panel.innerHTML =
    s.mode === 'fit'
      ? fitPanel(studio.mini)
      : s.mode === 'compare'
        ? comparePanel(studio.mini)
        : studioPanel(studio.previews());
  $('#markLens').hidden = s.mode !== 'fit';
  refreshFavorites();
  const strip = panel.querySelector('.lensList.extended');
  if (strip) {
    const active = strip.querySelector('.lens.active');
    const card = active.getBoundingClientRect(),
      list = strip.getBoundingClientRect();
    if (strip.scrollWidth > strip.clientWidth)
      strip.scrollLeft = card.left - list.left + (card.width - list.width) / 2;
    if (strip.scrollHeight > strip.clientHeight)
      strip.scrollTop = card.top - list.top + (card.height - list.height) / 2;
  }
}
function dimensions() {
  const kit = kitAt(),
    { left, width, shoulder } = kit.body,
    len = studio.lengths[s.a];
  const approx = len !== kit.length || kit.lens.lengthEstimated;
  const reach = $('[data-reach]');
  if (reach) reach.textContent = (approx ? '≈ ' : '') + Number(len.toFixed(2)) + ' mm';
  const svg = $('#dimensions');
  if (!s.measure || s.mode !== 'fit') {
    svg.replaceChildren();
    return;
  }
  const r = kit.lens.diameter / 2;
  const guide = Math.max(r, (kit.adapter?.diameter || 0) / 2) + 12;
  function line(a, b, text) {
    const [x, y] = studio.project(a),
      [u, v] = studio.project(b);
    if (Math.hypot(x - u, y - v) < 50) return '';
    const midX = (x + u) / 2,
      midY = (y + v) / 2;
    const w = text.length * 7 + 20;
    return `<g stroke="#ffdf45" stroke-width="1.4">
      <path d="M${x} ${y} L${u} ${v}"/>
      <circle cx="${x}" cy="${y}" r="3"/><circle cx="${u}" cy="${v}" r="3"/>
      <rect x="${midX - w / 2}" y="${midY - 13}" width="${w}" height="26" rx="6" stroke="none" fill="#101218" fill-opacity=".95"/>
      <text x="${midX}" y="${midY + 4.5}" font-size="13" font-weight="500" text-anchor="middle" stroke="none" fill="#ffdf45">${text}</text></g>`;
  }
  svg.innerHTML =
    line([left, shoulder + 12, -26], [left + width, shoulder + 12, -26], width + ' mm') +
    line([0, guide, 0], [0, guide, len], (approx ? '≈ ' : '') + Number(len.toFixed(2)) + ' mm') +
    line([-r, 0, len + 3], [r, 0, len + 3], 'Ø' + kit.lens.diameter + ' mm');
}
// Only draw in response to changes. During a gesture lower the pixel count,
// then render once at full resolution when the pointer comes to rest.
function schedule(fast = false) {
  if (fast) fastUntil = performance.now() + 120;
  if (!request) request = requestAnimationFrame(frame);
}
function frame(now) {
  request = 0;
  const dt = Math.min(60, now - last);
  last = now;
  if (animation) {
    const { to, from, start } = animation;
    const t = clamp((now - start) / 470, 0, 1);
    const ease = t * t * (3 - 2 * t);
    for (const key in to) s[key] = from[key] + (to[key] - from[key]) * ease;
    if (t === 1) animation = null;
  }
  if (s.rotate) s.yaw += dt * 0.018;
  quick = !!animation || s.rotate || now < fastUntil;
  studio.draw(quick);
  dimensions();
  $('#zoomValue').textContent = Math.round(s.zoom * 100) + '%';
  stage.classList.toggle('closeup', s.zoom > 1.5);
  $('#dialZoom').hidden = s.view !== 3 || s.mode !== 'fit' || s.zoom > 1.5;
  clearTimeout(refine);
  if (animation || s.rotate) schedule();
  else if (quick) refine = setTimeout(() => schedule(), 140);
}
function stop() {
  animation = null;
  s.rotate = false;
  refreshView();
}
function go(n, reset = false, instant = false) {
  stop();
  s.view = n;
  const [, yaw, pitch] = views[n];
  let delta = ((((yaw - s.yaw) % 360) + 540) % 360) - 180;
  const target = { yaw: s.yaw + delta, pitch };
  if (reset) Object.assign(target, { zoom: 1, x: 0, y: 0 });
  if (instant || reduceMotion.matches) Object.assign(s, target);
  else animation = { from: { ...s }, to: target, start: performance.now() };
  refreshView();
  schedule();
}
// A side view separates different lens lengths. With a shared lens it hides
// both bodies behind the same half of the wipe, so start from the front.
function comparisonView() {
  return s.a === s.b ? 1 : 2;
}
function reset() {
  s.tool = 'rotate';
  s.lightsPick = false;
  if (s.mode === 'studio') renderPanel();
  go(s.mode === 'compare' ? comparisonView() : 0, true);
  refresh();
}
function spin() {
  animation = null;
  s.rotate = !s.rotate;
  if (s.rotate) {
    s.view = -1;
    if (s.pitch > 78) s.pitch = 14;
  }
  refreshView();
  schedule();
}
function setMode(mode) {
  if (s.mode === mode) return;
  stop();
  const before = s.mode;
  s.mode = mode;
  $('#toast').hidden = true;
  s.lightsPick = false;
  s.tool = 'rotate';
  s.measure = false;
  if (mode === 'compare') {
    s.split = 0.5;
    go(comparisonView(), true, true);
  } else if (before === 'compare') go(0, true, true);
  else if (mode === 'fit') {
    s.zoom = 1;
    s.x = 0;
    s.y = 0;
  }
  refresh();
  renderPanel();
  panel.scrollTop = 0;
  if (matchMedia('(max-width:900px)').matches) window.scrollTo(0, 0);
  schedule();
}
function switchBody(id, slot = 'a') {
  if (!bodies[id] || s.body[slot] === id) return;
  // When both slots carry the same lens, swap bodies to keep the pair distinct.
  const other = slot === 'a' ? 'b' : 'a';
  if (s.a === s.b && s.body[other] === id) s.body[other] = s.body[slot];
  s.body[slot] = id;
  refreshGear();
}
function install(i, id = 'a') {
  if (!catalog[i] || i === s[id]) return;
  const other = id === 'a' ? 'b' : 'a';
  if (s[other] === i && s.body.a === s.body.b) s[other] = s[id];
  s[id] = i;
  s.preferred.set(catalog[i].lens.id, i);
  refreshGear();
}
function refreshGear() {
  if (s.mode === 'compare') {
    s.split = 0.5;
    if (s.a === s.b && s.view === 2) go(comparisonView(), true, true);
  }
  if (s.mode === 'fit' || s.zoom > 1.6 || Math.abs(s.x) + Math.abs(s.y) > 0.25) {
    s.zoom = 1;
    s.x = 0;
    s.y = 0;
  }
  if (!reduceMotion.matches)
    canvas.animate([{ opacity: 0.62 }, { opacity: 1 }], { duration: 270, easing: 'ease-out' });
  refresh();
  renderPanel();
  schedule();
}
function zoom(value) {
  animation = null;
  const prev = s.zoom;
  s.zoom = clamp(value, 0.5, 3.5);
  if (prev > 0) {
    s.x = (s.x * s.zoom) / prev;
    s.y = (s.y * s.zoom) / prev;
  }
  refreshView();
  schedule(true);
}
function setSlider(key, value, fast = true) {
  const slider = $('#' + key);
  if (!slider) return;
  if (key === 'focal' && s.zoom > 1.5 && Math.abs(s.y) > 0.12) go(3, true, true);
  if (key === 'focal') {
    s.focal.set(catalog[s.a].lens.id, value);
    slider.setAttribute('aria-valuetext', value + ' mm');
  } else s[key] = value;
  slider.value = value;
  slider.style.setProperty('--pct', (100 * (value - slider.min)) / (slider.max - slider.min) + '%');
  $('#' + key + 'Value').textContent = value + slider.dataset.unit;
  all('[data-stop]').forEach((b) => b.classList.toggle('active', +b.dataset.stop === value));
  schedule(fast);
}
function dial(name, n) {
  const d = dials[name],
    len = d.values.length;
  d.index = ((n % len) + len) % len;
  studio.adjustDial(name, d.index - beginning[name]);
  const sel = $('[data-dial="' + name + '"]');
  if (sel) sel.value = d.index;
  say(d.label + '  ' + d.values[d.index] + (name === 'evDial' && d.index < 19 ? ' EV' : ''));
  schedule(true);
}
function focusedDials() {
  go(3, true, true);
  studio.draw(true);
  const { left, width, shoulder } = kitAt().body;
  const project = (x) => studio.project([x, shoulder + 3, -24]);
  const [x, y] = project(left + width / 2);
  const base = project(left + width)[0] - project(left)[0];
  s.zoom = clamp(
    Math.min(canvas.clientWidth * 0.78, canvas.clientHeight * 1.18) / Math.abs(base),
    1,
    3.5
  );
  s.x = (0.5 - x / canvas.clientWidth) * s.zoom;
  s.y = (0.5 - y / canvas.clientHeight) * s.zoom + 0.085;
  say('点击或拖动机身拨盘');
  schedule();
}
function pickLight() {
  s.lightsPick = !s.lightsPick;
  stop();
  refresh();
  renderPanel();
  if (s.lightsPick) say('点选机身或镜筒表面');
}
function split(value) {
  s.split = clamp(value, 0.025, 0.975);
  divider.style.left = 100 * s.split + '%';
  studio.compareLine();
}
function fullscreen() {
  const open = stage.classList.toggle('expanded');
  if (open) document.body.classList.add('previewing');
  else document.body.classList.remove('previewing');
  $('#expand').innerHTML = icon(open ? 'shrink' : 'expand');
  $('#expand').title = open ? '退出全屏' : '全屏预览';
  $('#expand').setAttribute('aria-label', $('#expand').title);
  document.body.style.overflow = open ? 'hidden' : '';
  studio.resize();
  schedule();
}
function showLineup(view = 0) {
  stop();
  const box = $('#lineupBox');
  const key = shelfFor(kitAt().lens);
  const picks = key === 'own' ? nikonPrimes : shelves[key];
  const isM = key === 'm';
  const ringPicker = $('#lineupRing');
  if (!box.open) {
    $('#lineupBodies').innerHTML = bodySwitch();
    ringPicker.value = '';
    $('#lineupTitle').textContent = isM
      ? 'M 口装机图'
      : key === 'own'
        ? '尼克尔 Z 定焦装机图'
        : '手动镜头装机图';
    $('#lineupList').classList.toggle('mPicks', isM);
    $('#lineupList').style.setProperty('--pairs', Math.ceil(picks.length / 2));
    $('#ringChoice').hidden = !isM;
    $('#lineupRingName').textContent =
      isM && kitAt().adapter?.series ? kitAt().adapter.series + ' · ' : '';
  }
  all('#lineupBodies [data-camera]').forEach((b) => pressed(b, b.dataset.camera === s.body.a));
  // A gallery override only affects the fitted kit after choosing a picture.
  const chosen = picks.map((lens) => {
    const i = lens.id === kitAt().lens.id ? s.a : chosenKit(lens);
    if (!isM || !ringPicker.value) return i;
    const finish = ringPicker.value === 'match' ? lens.finish : ringPicker.value;
    const match = catalog.findIndex((k) => k.lens.id === lens.id && k.adapter?.finish === finish);
    return match < 0 ? i : match;
  });
  const [, yaw, pitch] = views[view];
  all('[data-angle]').forEach((button) => pressed(button, +button.dataset.angle === view));
  $('#lineupList').innerHTML = lineupCards(
    studio.lineup(chosen, view === 0 ? -39 : yaw, view === 0 ? 17 : pitch)
  );
  if (!box.open) box.showModal();
}
function capture() {
  stop();
  $('#flash').animate([{ opacity: 0.78 }, { opacity: 0 }], { duration: 260 });
  const photo = $('#photo'),
    save = $('#save');
  photo.onload = () => {
    $('#photoSize').textContent = photo.naturalWidth + ' × ' + photo.naturalHeight + '  ·  PNG';
  };
  const image = studio.photo();
  photo.src = save.href = image;
  const filename = (slot) => {
    const { body, lens, adapter } = kitAt(slot);
    const name = /^\d+(-\d+)?$/.test(lens.id) ? lens.id + 'mm' : lens.id;
    return body.file + '-' + name + (adapter ? '+' + adapter.id : '');
  };
  save.download = filename('a') + (s.mode === 'compare' ? '-vs-' + filename('b') : '') + '.png';
  $('#photoBox').showModal();
}
function buttons() {
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.mode) return setMode(d.mode);
    if (d.camera) {
      if (s.body.a === d.camera) return;
      switchBody(d.camera);
      if ($('#lineupBox').open) showLineup(+$('#lineupViews .active').dataset.angle);
      else $('#panel [data-camera="' + d.camera + '"]').focus({ preventScroll: true });
      return;
    }
    if (d.shelf) {
      const lens = s.shelf[d.shelf];
      if (lens.id !== kitAt().lens.id) install(chosenKit(lens));
      return;
    }
    if (d.angle != null) {
      if (!button.classList.contains('active')) showLineup(+d.angle);
      return;
    }
    if (d.preview != null) {
      $('#lineupBox').close();
      install(+d.preview);
      go(+$('#lineupViews .active').dataset.angle, true, true);
      return;
    }
    if (d.view != null) return go(+d.view, true);
    if (d.lens != null) return install(+d.lens);
    if (d.step) return zoom(s.zoom + Number(d.step) * 0.1);
    if (d.stop) return setSlider('focal', +d.stop, false);
    if (d.tool) {
      s.tool = d.tool;
      s.lightsPick = false;
      refresh();
      renderPanel();
      return;
    }
    if (d.scene != null) {
      s.scene = +d.scene;
      refresh();
      renderPanel();
      schedule();
      return;
    }
    if (button.hasAttribute('data-close')) return button.closest('dialog').close();
    switch (button.id) {
      case 'lineup':
        showLineup();
        break;
      case 'help':
        $('#helpBox').showModal();
        break;
      case 'capture':
        capture();
        break;
      case 'spin':
        spin();
        break;
      case 'reset':
        reset();
        break;
      case 'zoomValue':
        s.x = s.y = 0;
        zoom(1);
        break;
      case 'measure':
        s.measure = !s.measure;
        refresh();
        dimensions();
        break;
      case 'gridButton':
        s.grid = !s.grid;
        refresh();
        break;
      case 'expand':
        fullscreen();
        break;
      case 'dialZoom':
      case 'toDials':
        focusedDials();
        break;
      case 'outline':
        s.outline = !s.outline;
        renderPanel();
        studio.compareLine();
        break;
      case 'sameLens':
        s.b = s.a;
        if (s.body.a === s.body.b) s.body.b = Object.keys(bodies).find((id) => id !== s.body.a);
        refreshGear();
        break;
      case 'swap':
        [s.a, s.b] = [s.b, s.a];
        [s.body.a, s.body.b] = [s.body.b, s.body.a];
        refresh();
        renderPanel();
        schedule();
        break;
      case 'pick':
        pickLight();
        break;
      case 'resetLight':
        Object.assign(s, lightDefault);
        s.lightsPick = false;
        renderPanel();
        refresh();
        schedule();
        break;
    }
  });
  panel.addEventListener('input', (e) => {
    if (e.target.type === 'range') setSlider(e.target.id, e.target.valueAsNumber);
  });
  $('#bodyPicker').addEventListener('change', (e) => switchBody(e.target.value));
  $('#lineupRing').addEventListener('change', () => showLineup(+$('#lineupViews .active').dataset.angle));
  panel.addEventListener('change', (e) => {
    const { dial: name, select: id, body } = e.target.dataset;
    if (body) return switchBody(e.target.value, body);
    if (id) {
      const slot = id === 'b' ? 'b' : 'a';
      const lens = lenses[+e.target.value];
      let i = chosenKit(lens);
      const other = s[slot === 'a' ? 'b' : 'a'];
      if (s.mode === 'compare' && s.body.a === s.body.b && i === other) {
        const alt = catalog.findIndex((kit, j) => kit.lens.id === lens.id && j !== other);
        if (alt >= 0) i = alt;
      }
      install(i, slot);
    }
    const slot = e.target.dataset.adapter;
    if (slot) install(kitIndex(catalog[s[slot]].lens.id, e.target.value), slot);
    if (name) {
      dial(name, +e.target.value);
      if (s.pitch < 65) focusedDials();
    }
  });
  $('#lineupBox').addEventListener('close', () => $('#lineupList').replaceChildren());
  all('dialog').forEach((dialog) =>
    dialog.addEventListener('click', (e) => {
      const r = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      )
        dialog.close();
    })
  );
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || $('dialog[open]') || e.target.matches('input,select'))
      return;
    if (e.key === 'Escape') {
      if (stage.classList.contains('expanded')) fullscreen();
      else if (s.lightsPick) pickLight();
    }
    if (e.key === ' ' && !e.target.matches('button')) {
      e.preventDefault();
      spin();
    }
    if (/^[1-5]$/.test(e.key)) go(+e.key - 1, true);
    if (e.key === '+' || e.key === '=') zoom(s.zoom + 0.1);
    if (e.key === '-') zoom(s.zoom - 0.1);
  });
}
function gestures() {
  const pointers = new Map();
  let drag = null,
    pinch = 0,
    tap = null;
  const pos = (e) => {
    const rect = canvas.getBoundingClientRect();
    return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
  };
  const distance = () => {
    const [a, b] = pointers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  function hitDial(e) {
    const hit = s.mode === 'fit' && !animation && !s.rotate && studio.dialAt(...pos(e));
    dialMark.hidden = !hit;
    if (!hit) return null;
    const size = hit.radius * 2 + 6;
    Object.assign(dialMark.style, {
      left: hit.x + 'px',
      top: hit.y + 'px',
      width: size + 'px',
      height: size + 'px',
    });
    return hit.name;
  }
  canvas.addEventListener('pointerleave', () => {
    dialMark.hidden = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 1) return;
    stop();
    pointers.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      pinch = distance();
      drag = null;
      return;
    }
    if (pointers.size > 2) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      yaw: s.yaw,
      pitch: s.pitch,
      panX: s.x,
      panY: s.y,
      dial: hitDial(e),
      steps: 0,
      moved: false,
      move: e.shiftKey || s.tool === 'move' || e.button === 1,
    };
    canvas.classList.add('grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) {
      if (!drag && s.pitch > 25) hitDial(e);
      return;
    }
    pointers.set(e.pointerId, e);
    if (pointers.size >= 2) {
      const next = distance();
      if (pinch > 0) zoom((s.zoom * next) / pinch);
      pinch = next;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 3 && !drag.moved) return;
    drag.moved = true;
    if (drag.dial) {
      const steps = Math.trunc((dx - dy) / 12);
      if (steps !== drag.steps) dial(drag.dial, dials[drag.dial].index - steps + drag.steps);
      drag.steps = steps;
      return;
    }
    if (drag.move) {
      s.x = clamp(drag.panX + dx / canvas.clientWidth, -0.7, 0.7);
      s.y = clamp(drag.panY + dy / canvas.clientHeight, -0.7, 0.7);
    } else {
      s.yaw = drag.yaw - (dx * 240) / Math.max(canvas.clientWidth, 510);
      s.pitch = clamp(drag.pitch + (dy * 155) / canvas.clientHeight, -78, 89.97);
      if (s.view !== -1) {
        s.view = -1;
        refreshView();
      }
    }
    schedule(true);
  });
  function up(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.classList.remove('grabbing');
    if (drag && !drag.moved && e.type === 'pointerup') {
      if (s.lightsPick) {
        const hit = studio.hit(...pos(e));
        if (hit && hit.azimuth != null) {
          s.azimuth = hit.azimuth;
          s.altitude = hit.altitude;
          pickLight();
          say('主光方向 ' + s.azimuth + '°  /  高度 ' + s.altitude + '°');
          schedule();
        } else say('请点选镜筒或机身表面');
      } else if (drag.dial) dial(drag.dial, dials[drag.dial].index - 1);
      else if (
        tap &&
        e.timeStamp - tap.time < 330 &&
        Math.hypot(tap.x - e.clientX, tap.y - e.clientY) < 24
      ) {
        tap = null;
        reset();
      } else tap = { time: e.timeStamp, x: e.clientX, y: e.clientY };
    }
    drag = null;
    if (e.pointerType === 'touch') dialMark.hidden = true;
    if (!pointers.size) schedule();
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  let wheelAt = 0;
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const id = hitDial(e);
      if (id) {
        if (!wheelAt || e.timeStamp - wheelAt > 90) {
          dial(id, dials[id].index + Math.sign(e.deltaY));
          wheelAt = e.timeStamp;
        }
      } else zoom(s.zoom * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.00135)));
    },
    { passive: false }
  );
  const dragSplit = (e) => split(pos(e)[0]);
  divider.addEventListener('pointerdown', (e) => {
    divider.setPointerCapture(e.pointerId);
    dragSplit(e);
  });
  divider.addEventListener('pointermove', (e) => {
    if (divider.hasPointerCapture(e.pointerId)) dragSplit(e);
  });
  divider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      split(s.split + (e.key === 'ArrowLeft' ? -0.03 : 0.03));
    }
  });
}
function init() {
  try {
    studio = makeStudio(canvas);
    $('#bodyPicker').innerHTML = bodyOptions('a');
    refresh();
    refreshFavorites = setupFavorites({
      lenses: Object.values(shelves).flat(),
      images: new Map(lenses.map((lens, index) => [lens.id, studio.mini[index]])),
      current: () => kitAt().lens,
      notify: say,
      tryLens(lens) {
        setMode('fit');
        install(chosenKit(lens));
        panel.scrollTop = 0;
        if (matchMedia('(max-width:900px)').matches) window.scrollTo(0, 0);
        go(0, true, true);
      },
    });
    renderPanel();
    buttons();
    gestures();
    studio.draw(false);
    if (lineupOnOpen) showLineup();
    $('#loading').hidden = true;
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    new ResizeObserver(() => {
      if (canvas.clientWidth === w && canvas.clientHeight === h) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      studio.resize();
      schedule();
    }).observe(stage);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      $('#loading').textContent = '图形上下文已中断，请刷新页面';
      $('#loading').hidden = false;
    });
  } catch (err) {
    console.error(err);
    $('#loading').textContent = '无法加载三维相机，请检查浏览器是否启用了 WebGL 2 和硬件加速。';
  }
}
requestAnimationFrame(() => requestAnimationFrame(init));
