import { Group } from 'three';
import * as lensModels from '../lenses.js';
import * as adapterModels from '../adapters.js';

export function factory(spec, kind) {
  const models = kind === 'lens' ? lensModels : adapterModels;
  const key = spec.model ?? (kind === 'lens' ? 'createGenericLens' : 'createGenericAdapter');
  if (!Object.hasOwn(models, key) || typeof models[key] !== 'function')
    throw new Error(`器材 ${spec.id} · 未注册的模型 ${key}`);
  return models[key];
}

// Each part is constructed once. A and B render in sequence so either slot
// may independently use the very same lens with a different adapter.
export function createMount() {
  const group = new Group();
  group.name = 'Camera mount';
  const lenses = new Map(),
    adapters = new Map();
  function part(spec, kind) {
    const cache = kind === 'lens' ? lenses : adapters;
    if (!cache.has(spec.id)) {
      const mesh = factory(spec, kind)(spec);
      mesh.visible = false;
      cache.set(spec.id, mesh);
      group.add(mesh);
    }
    return cache.get(spec.id);
  }
  let lens, adapter;
  function show(kit, mm, withAdapter = true) {
    if (lens) lens.visible = false;
    if (adapter) adapter.visible = false;
    adapter = withAdapter && kit.adapter ? part(kit.adapter, 'adapter') : null;
    if (adapter) adapter.visible = true;
    lens = part(kit.lens, 'lens');
    lens.visible = true;
    lens.position.z = adapter ? kit.offset : 0;
    if (lens.userData.focal !== mm) lens.userData.setFocal?.(mm);
    return (lens.userData.length ?? kit.lens.length) + lens.position.z;
  }
  function visibleParts() {
    return adapter ? [lens, adapter] : [lens];
  }
  return { group, show, visibleParts };
}
