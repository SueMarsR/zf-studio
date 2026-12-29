// The origin is the camera's flange, in mm. An adapter's length is the
// installed distance between its two mating planes, not the case length.
import { bodies, mountName } from './bodies.js';

function check(ok, id, message) {
  if (!ok) throw new Error(`器材 ${id} · ${message}`);
}
const positive = (n) => Number.isFinite(n) && n > 0;
const plain = (s) =>
  typeof s === 'string' && s.trim() === s && s.length > 0 && !/[<>\u0000-\u001f]/.test(s);
const safeId = (id) => plain(id) && /^[a-z0-9][a-z0-9_-]*$/i.test(id);

function validateParts(parts, kind) {
  const ids = new Set();
  for (const part of parts) {
    const id = part?.id;
    check(safeId(id), kind, 'id 只能包含英文字母、数字、下划线和连字符');
    check(!ids.has(id), id, '重复的 ' + kind + ' id');
    ids.add(id);
    check(plain(part.name), id, '缺少有效的 name');
    for (const key of ['weight', 'diameter', 'length'])
      check(positive(part[key]), id, key + ' 必须是正数');
    if (part.source != null)
      check(
        plain(part.source) && /^https?:\/\//.test(part.source) && URL.canParse(part.source),
        id,
        'source 必须是产品网页链接'
      );
    if (part.color != null) check(/^#[\da-f]{6}$/i.test(part.color), id, 'color 应为六位十六进制颜色');
    if (part.model != null) check(safeId(part.model), id, 'model 必须是已注册的模型名称');
    if (part.finish != null)
      check(['black', 'silver'].includes(part.finish), id, 'finish 应为 black 或 silver');
    if (part.foot != null) {
      const { bottom, start, end, width } = part.foot;
      check(
        Number.isFinite(bottom) &&
          bottom < 0 &&
          Number.isFinite(start) &&
          start >= 0 &&
          positive(end) &&
          end > start &&
          positive(width),
        id,
        '脚座尺寸有误'
      );
    }
  }
}
function validateLens(lens) {
  const { id, stops, aperture, extension = 0 } = lens;
  for (const key of ['mount', 'type', 'f']) check(plain(lens[key]), id, key + ' 缺失或无效');
  if (lens.shelf != null)
    check(
      lens.shelf === 'm' && lens.mount === 'Leica M' && lens.recommendation && lens.finish,
      id,
      'M 口精选需指定 Leica M、推荐语和镜身颜色'
    );
  if (lens.overallLength != null)
    check(
      positive(lens.overallLength) && lens.overallLength >= lens.length,
      id,
      '全长不能小于安装面到前端的长度'
    );
  for (const key of ['manual', 'contacts', 'lengthEstimated'])
    if (lens[key] != null) check(typeof lens[key] === 'boolean', id, key + ' 应为布尔值');
  if (lens.recommendation != null)
    check(
      lens.manual && plain(lens.series) && plain(lens.brand),
      id,
      '手动精选需填写 manual、brand 和 series'
    );
  for (const key of ['weightNote', 'shortName', 'recommendation', 'brand', 'series'])
    if (lens[key] != null) check(plain(lens[key]), id, key + ' 无效');
  if (lens.focus != null) check(plain(lens.focus) || positive(lens.focus), id, 'focus 无效');
  if (lens.filter != null) check(positive(lens.filter), id, 'filter 必须是正数');
  check(
    Array.isArray(stops) &&
      stops.length &&
      stops.every((n, i) => positive(n) && (!i || n > stops[i - 1])),
    id,
    'stops 必须按焦距升序排列'
  );
  check(
    Number.isFinite(extension) && extension >= 0 && (!extension || stops.length > 1),
    id,
    'extension 必须非负且定焦镜头不能变焦伸长'
  );
  if (Array.isArray(aperture)) {
    check(
      aperture.length > 0 &&
        aperture.every(
          (pair, i) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            positive(pair[1]) &&
            positive(pair[0]) &&
            pair[0] <= stops.at(-1) &&
            (i ? pair[0] > aperture[i - 1][0] : pair[0] === stops[0])
        ),
      id,
      'aperture 分段需从最短焦距开始并升序排列'
    );
  } else check(positive(aperture), id, 'aperture 必须为正数或光圈分段数组');
  const range = stops.length === 1 ? String(stops[0]) : stops[0] + '–' + stops.at(-1);
  return { ...lens, range, extension, label: lens.shortName || range + 'mm ' + lens.f };
}

export function apertureAt(lens, mm) {
  if (!Array.isArray(lens.aperture)) return lens.aperture;
  let value = lens.aperture[0][1];
  for (const [start, f] of lens.aperture) {
    if (mm < start) break;
    value = f;
  }
  return value;
}

export function makeKit(lens, adapter = null, body = bodies.zf) {
  const native = lens.mount === mountName;
  const permitted = native
    ? !adapter
    : adapter?.bodyMount === mountName &&
      adapter.lensMount === lens.mount &&
      (!lens.adapterIds || lens.adapterIds.includes(adapter.id));
  check(permitted, lens.id, '镜头、转接环和机身卡口不匹配');
  const offset = adapter?.length || 0;
  const foot = lens.foot
    ? { ...lens.foot, start: lens.foot.start + offset, end: lens.foot.end + offset }
    : adapter?.foot;
  const length = lens.length + offset;
  return {
    id: adapter ? lens.id + '+' + adapter.id : lens.id,
    lens,
    adapter,
    offset,
    foot,
    length,
    weight: body.weight + lens.weight + (adapter?.weight || 0),
    bottom: Math.min(body.bottom, -lens.diameter / 2, -(adapter?.diameter || 0) / 2, foot?.bottom ?? 0),
  };
}

export function createInventory({ lenses, adapters = [] }) {
  check(Array.isArray(lenses) && lenses.length, '目录', '至少需要一支镜头');
  check(Array.isArray(adapters), '目录', 'adapters 必须为数组');
  validateParts(lenses, '镜头');
  validateParts(adapters, '转接环');
  for (const a of adapters) {
    check(
      plain(a.lensMount) && plain(a.bodyMount) && a.lensMount !== a.bodyMount,
      a.id,
      '转接环的两端卡口必须有效且不同'
    );
  }
  const items = lenses.map(validateLens);
  const kits = [];
  for (const lens of items) {
    if (lens.mount === mountName) {
      check(lens.adapterIds == null, lens.id, '原生镜头不使用转接环');
      kits.push(makeKit(lens));
      continue;
    }
    const matching = adapters.filter((a) => a.lensMount === lens.mount && a.bodyMount === mountName);
    const ids = lens.adapterIds ?? matching.map((a) => a.id);
    check(
      Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length,
      lens.id,
      '需要 ' + lens.mount + ' → ' + mountName + ' 转接环，或检查 adapterIds 是否为空或重复'
    );
    for (const id of ids) {
      const adapter = matching.find((a) => a.id === id);
      check(adapter, lens.id, '转接环 ' + id + ' 不存在或卡口不匹配');
      kits.push(makeKit(lens, adapter));
    }
  }
  return { lenses: items, adapters, kits };
}
