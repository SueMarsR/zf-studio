import {
  catalog,
  kitAt,
  shelfFor,
  shelves,
  isNikkor,
  nikonPrimes,
  lenses,
  lensName,
  lensIndex,
  chosenKit,
  focalAt,
  scenes,
  dials,
  state as s,
} from './catalog.js';
import { icon } from './icons.js';
import { bodies, mountName } from './gear/bodies.js';

const html = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const count = (n) => String(n).padStart(2, '0');
const filter = (l) => (l.filter ? 'Ø' + l.filter + ' mm' : '—');
const focus = (l) => (l.focus ? html(l.focus) + ' m' : '—');
const grams = (weight) => Number(weight.toFixed(2)) + ' g';
const mm = (length) => Number(length.toFixed(2)) + ' mm';
const title = (label, action = '') => `<div class="groupTitle"><h2>${label}</h2>${action}</div>`;
const tick = `<span class="tick">${icon('check')}</span>`;
const row = (label, value) => `<div class="row"><span>${label}</span><strong>${value}</strong></div>`;

const options = (items, n) =>
  items
    .map((item, i) => `<option value="${i}" ${i === n ? 'selected' : ''}>${html(item)}</option>`)
    .join('');
const finishName = { black: '黑', silver: '银' };
export function installedName(index) {
  const { lens, adapter } = catalog[index];
  if (shelfFor(lens) === 'm') {
    const ring = adapter.finish ? finishName[adapter.finish] + '环' : adapter.name;
    return `${lens.brand} ${lens.series} ${lens.range}mm ${lens.f} · ${finishName[lens.finish]}镜 + ${ring}`;
  }
  if (lens.recommendation)
    return lens.name.replace(' Aspherical', '') + (adapter ? ' + ' + adapter.id.toUpperCase() : '');
  return lensName(index);
}
const reach = (kit) => (kit.lens.lengthEstimated ? '≈ ' : '') + mm(kit.length);
export function bodySwitch() {
  return `<div class="bodySwitch" role="group" aria-label="选择机身">${Object.values(bodies)
    .map(
      (body) =>
        `<button data-camera="${body.id}" aria-pressed="${s.body.a === body.id}">${html(body.name)}</button>`
    )
    .join('')}</div>`;
}
export function bodyOptions(slot) {
  return Object.values(bodies)
    .map(
      (body) =>
        `<option value="${body.id}" ${s.body[slot] === body.id ? 'selected' : ''}>${html(body.name)}</option>`
    )
    .join('');
}
function lensSelect(id, i) {
  const items = lenses.map((l) =>
    lenses.some((other) => other.id !== l.id && other.label === l.label) ? l.name : l.label
  );
  return `<select aria-label="${id === 'lens' ? '选择镜头' : id.toUpperCase() + ' 组镜头'}" class="selectLens" data-select="${id}">${options(items, lensIndex(i))}</select>`;
}
function adapterSelect(slot) {
  const kit = catalog[s[slot]];
  if (!kit.adapter) return '';
  const choices = catalog.filter((item) => item.lens.id === kit.lens.id).map((item) => item.adapter);
  const title = html(kit.lens.mount) + ' → ' + mountName;
  return `<div class="adapter">
    <div class="row"><span>转接环</span><small>${title}</small></div>
    <select aria-label="${slot.toUpperCase()} 组转接环" class="selectLens" data-adapter="${slot}" ${choices.length === 1 ? 'disabled' : ''}>
      ${choices.map((a) => `<option value="${a.id}" ${a.id === kit.adapter.id ? 'selected' : ''}>${html(a.name)}</option>`).join('')}
    </select>
    <div class="row"><span>增加 ${mm(kit.offset)}</span><span>+ ${grams(kit.adapter.weight)}</span></div>
  </div>`;
}
export function slider(key, label, val, min, max, step, unit) {
  const pct = ((val - min) / (max - min)) * 100;
  return `<div class="sliderBlock">
    <div class="sliderLabel"><label for="${key}">${label}</label><output id="${key}Value">${val}${unit}</output></div>
    <input id="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-unit="${unit}" style="--pct:${pct}%">
  </div>`;
}

function focal(i) {
  const { stops } = catalog[i].lens;
  const min = stops[0],
    max = stops[stops.length - 1];
  if (min === max) return '<div class="fixed">' + row('定焦镜头', mm(min)) + '</div>';
  const ticks = [min];
  for (const t of stops.slice(1, -1)) {
    const gap = (max - min) * 0.11;
    if (t - ticks[ticks.length - 1] >= gap && max - t >= gap) ticks.push(t);
  }
  ticks.push(max);
  return (
    slider('focal', '焦距', focalAt(i), min, max, stops.every(Number.isInteger) ? 1 : 0.1, ' mm') +
    '<div class="ticks">' +
    ticks
      .map(
        (t) =>
          `<button style="left:${(100 * (t - min)) / (max - min)}%" data-stop="${t}" class="${focalAt(i) === t ? 'active' : ''}">${t}</button>`
      )
      .join('') +
    '</div>'
  );
}

export function fitPanel(images) {
  const kit = kitAt(),
    current = kit.lens;
  const key = shelfFor(current),
    shelf = shelves[key],
    manual = key !== 'own';
  const names = {
    own: shelves.own?.every(isNikkor) ? '尼克尔 Z' : '镜头库',
    manual: '手动精选',
    m: 'M 口',
  };
  const tabs = Object.keys(shelves);
  const heading =
    tabs.length > 1
      ? `<div class="shelves">${tabs.map((id) => `<button data-shelf="${id}" aria-pressed="${key === id}">${names[id]}</button>`).join('')}</div>`
      : `<h2>${names[key]}</h2>`;
  const action =
    manual || nikonPrimes.length
      ? `<button id="lineup" class="text">${icon('grid')}${manual ? '装机图' : '定焦装机图'}</button>`
      : `<span class="counter"><b>${count(shelf.findIndex((l) => l.id === current.id) + 1)}</b> / ${count(shelf.length)}</span>`;
  let layout = '';
  if (key === 'm') layout = ' picks mPicks';
  else if (manual) layout = ' picks';
  else if (shelf.length > 4) layout = shelf.every(isNikkor) ? ' picks nikonGrid' : ' extended';
  else if (shelf.length === 4) layout = ' four';
  const cards = shelf
    .map((l) => {
      const i = lenses.indexOf(l);
      const active = l.id === current.id;
      const describe =
        key === 'm'
          ? l.series + ' · ' + finishName[l.finish]
          : manual
            ? l.series
            : l.shortName || l.f + (l.mount === mountName ? '' : ' · ' + l.mount);
      return `<button class="lens ${active ? 'active' : ''}" data-lens="${active ? s.a : chosenKit(l)}" data-lens-id="${l.id}" aria-pressed="${active}" aria-label="${html(l.name)}" title="${html(l.name)}">
      <img src="${images[i]}" draggable="false" alt="">
      <span class="lensName"><span class="focal">${l.range}<span class="mm">mm</span>${manual ? ' ' + html(l.f) : ''}</span><span class="desc">${html(describe)}</span></span>
      ${active ? tick : ''}
    </button>`;
    })
    .join('');
  const controls = kit.body.dials
    .map((key) => {
      const d = dials[key];
      return `<label class="dial">${d.label}<select data-dial="${key}" aria-label="${d.name}">${options(d.values, d.index)}</select></label>`;
    })
    .join('');
  return `<section class="group">
    <div class="bodyRow"><h2>机身</h2>${bodySwitch()}</div>
    <div class="groupTitle">${heading}${action}</div>
    <div class="lensList${layout}" style="--pairs:${Math.ceil(shelf.length / 2)}">${cards}</div>
    ${manual ? `<div class="row pickNote"><strong>${html(current.recommendation)}</strong>${current.source ? `<a href="${html(current.source)}" target="_blank" rel="noopener noreferrer">原厂资料 ↗</a>` : ''}</div>` : ''}
    ${adapterSelect('a')}
    ${manual && current.stops.length === 1 ? '' : focal(s.a)}
  </section>
  <section class="group">
    ${title('器材参数', !manual && current.source ? `<a class="sourceLink" href="${html(current.source)}" target="_blank" rel="noopener noreferrer">原厂资料 ↗</a>` : '')}
    ${row('镜头类型', (current.manual ? '手动 · ' : '') + html(current.type))}
    ${current.manual ? row('卡口', html(current.mount) + (kit.adapter ? ' · 转接' : ' · 直装')) : ''}
    ${current.contacts !== undefined ? row('电子触点', current.contacts ? '有' : '无') : ''}
    ${row('镜头尺寸' + (current.extension ? ' <small>收起时</small>' : ''), 'Ø' + current.diameter + ' × ' + mm(current.overallLength ?? current.length))}
    ${current.overallLength ? row('镜头安装面至前端', (current.lengthEstimated ? '≈ ' : '') + mm(current.length)) : ''}
    ${kit.adapter ? row('安装长度 <small>含转接环</small>', '<span data-reach>' + reach(kit) + '</span>') : ''}
    ${row('滤镜口径', filter(current))}
    ${row(kit.adapter ? '最近对焦 <small>镜头标称</small>' : '最近对焦距离', focus(current))}
    ${row('机身重量', grams(kit.body.weight))}
    ${row('镜头重量' + (current.weightNote ? ' <small>' + html(current.weightNote) + '</small>' : ''), grams(current.weight))}
    ${row('组合重量 <small>含电池和存储卡</small>', grams(kit.weight))}
  </section>
  <section class="group">
    ${title('机身拨盘', `<button class="text" id="toDials">俯视操作 ${icon('arrow')}</button>`)}
    <div class="dials">${controls}</div>
  </section>`;
}

export function comparePanel(images) {
  const pair = (id) =>
    `<div class="pair"><span class="badge ${id}">${id.toUpperCase()}</span><img src="${images[lensIndex(s[id])]}" alt="">
      <div class="pairChoices">
        <select class="selectLens" data-body="${id}" aria-label="${id.toUpperCase()} 组机身">${bodyOptions(id)}</select>
        ${lensSelect(id, s[id])}
      </div>
    </div>${adapterSelect(id)}`;
  const selected = [kitAt('a'), kitAt('b')];
  const table = (label, fn) =>
    `<div class="row tableRow"><span>${label}</span><strong>${fn(selected[0])}</strong><strong>${fn(selected[1])}</strong></div>`;
  const rings = selected.some((kit) => kit.adapter);
  const notes = [
    ...new Set(
      selected.filter((k) => k.lens.weightNote).map((k) => k.lens.range + 'mm ' + html(k.lens.weightNote))
    ),
  ];
  return `<section class="group">
    ${title(
      '对比组合',
      `<div class="pairActions"><button class="text" id="sameLens" title="保留 A 组镜头，给 B 组换上另一台机身" ${s.a === s.b ? 'disabled' : ''}>同镜头比机身</button>
       <button id="swap" title="交换两组器材" aria-label="交换两组器材">${icon('arrows')}</button></div>`
    )}
    ${pair('a')}${pair('b')}
    <button class="switch ${s.outline ? 'on' : ''}" aria-pressed="${s.outline}" id="outline">轮廓差异<i></i></button>
    <p class="notes">${s.outline ? '绿色和橙色分别标记 A 和 B 独有的轮廓区域。' : '两套组合按机身卡口对齐，拖动分界线对比。'}</p>
    </section>
    <section class="group">
      ${title('规格对比')}
      ${table('机身', (k) => k.body.name.replace('Nikon ', ''))}
      ${table('机身宽度', (k) => mm(k.body.width))}
      ${table('机身高度', (k) => mm(k.body.height))}
      ${table('机身厚度', (k) => mm(k.body.depth))}
      ${table('机身重量', (k) => grams(k.body.weight))}
      ${table('镜头', (k) => k.lens.range + ' mm')}
      ${selected.some((k) => k.lens.manual) ? table('对焦方式', (k) => (k.lens.manual ? '手动' : k.lens.manual === false ? '自动 / 手动' : '—')) : ''}
      ${table('最大光圈', (k) => html(k.lens.f.split(' ')[0]))}
      ${table('镜身长度', (k) => mm(k.lens.overallLength ?? k.lens.length))}
      ${rings ? (selected.some((k) => k.adapter?.finish) ? table('转接环颜色', (k) => finishName[k.adapter?.finish] ?? '—') : '') + table('转接环长度', (k) => (k.adapter ? mm(k.offset) : '直装')) + table('安装长度', reach) : ''}
      ${table('最大直径', (k) => mm(k.lens.diameter))}
      ${table('滤镜口径', (k) => filter(k.lens))}
      ${table('最近对焦', (k) => focus(k.lens))}
      ${table('镜头重量', (k) => grams(k.lens.weight))}
      ${rings ? table('转接环重量', (k) => (k.adapter ? grams(k.adapter.weight) : '—')) : ''}
      ${table('组合重量', (k) => grams(k.weight))}
      <p class="notes">标称尺寸按镜头收起时计算。组合重量含电池、存储卡${rings ? '和所选转接环' : ''}。${notes.join('，')}${notes.length ? '。' : ''}</p>
    </section>`;
}
export function studioPanel(pictures) {
  return `<section class="group">
    ${title('影棚布景')}
    <div class="sceneList">${scenes
      .map(
        (name, n) => `
      <button data-scene="${n}" class="sceneButton ${n === s.scene ? 'active' : ''}" aria-pressed="${n === s.scene}">
        <img class="sceneImage" src="${pictures[n]}" alt="">${name}${n === s.scene ? tick : ''}
      </button>`
      )
      .join('')}
    </div>
    </section>
    <section class="group">
      ${title('灯光', `<button id="resetLight" title="重置灯光" aria-label="重置灯光">${icon('reset')}</button>`)}
      ${slider('azimuth', '主光方向', s.azimuth, -180, 180, 1, '°')}
      ${slider('altitude', '主光高度', s.altitude, -90, 90, 1, '°')}
      ${slider('power', '主光强度', s.power, 0, 200, 1, '%')}
      ${slider('exposure', '曝光', s.exposure, -2, 2, 0.1, ' EV')}
      ${slider('reflect', '地面反射', s.reflect, 0, 150, 1, '%')}
      <button id="pick" class="pickLight ${s.lightsPick ? 'on' : ''}" aria-pressed="${s.lightsPick}">${icon('target')}${s.lightsPick ? '点选机身或镜筒' : '找高光'}</button>
    </section>
    <section class="group">${title('镜头')}${lensSelect('lens', s.a)}${adapterSelect('a')}${focal(s.a)}</section>`;
}

export function lineupCards(items) {
  return items
    .map(({ index, image }) => {
      const kit = kitAt('a', index);
      const { lens, weight, adapter } = kit;
      const isM = shelfFor(lens) === 'm';
      const ring =
        isM && adapter?.finish ? finishName[adapter.finish] + '环' : adapter ? '含转接环' : 'Z 直装';
      const label = isNikkor(lens)
        ? 'NIKKOR Z'
        : lens.name.startsWith(lens.brand + ' ' + lens.series)
          ? lens.series
          : lens.brand;
      return `<button data-preview="${index}" class="combo" aria-label="试装 ${html(lens.name)}${isM ? ' · ' + ring : ''}">
      <img src="${image}" alt="">
      <span class="comboTitle">${html(label)}${isM ? ' · ' + finishName[lens.finish] : ''} <b>${lens.range}mm ${html(lens.f)}</b></span>
      <span class="comboDetails">${ring} · ${reach(kit)} · ${grams(weight)}</span>
    </button>`;
    })
    .join('');
}
