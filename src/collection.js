// A lens finish has a stable catalogue ID. Neither the body nor the adapter
// belongs to that ID. Keep the user's inventory out of the public bundle.
export const collectionKey = 'zf-studio:collection:v1';
export const markNames = { owned: '已拥有', wanted: '想要' };

function decode(json) {
  const data = JSON.parse(json);
  if (data?.format !== collectionKey) throw new Error('请选择 Zf Studio 导出的收藏清单');
  const result = new Map();
  for (const kind of Object.keys(markNames)) {
    if (!Array.isArray(data[kind])) throw new Error('清单格式不正确');
    for (const id of data[kind]) {
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/i.test(id) || result.has(id))
        throw new Error('清单包含无效或重复的镜头');
      result.set(id, kind);
    }
  }
  return result;
}

export function createCollection(lenses, storage) {
  const known = new Set(lenses.map((l) => l.id));
  let marks = new Map(),
    temporary = !storage;
  function read() {
    if (temporary) return;
    try {
      const text = storage.getItem(collectionKey);
      marks = text === null ? new Map() : decode(text);
    } catch {
      // Keep malformed or inaccessible storage intact. Browsing and exporting
      // should still work when a private window disallows persistent storage.
      temporary = true;
    }
  }
  function exportJSON() {
    const data = { format: collectionKey, owned: [], wanted: [] };
    for (const [id, kind] of marks) data[kind].push(id);
    return JSON.stringify(data, null, 2) + '\n';
  }
  function save() {
    if (temporary) return;
    try {
      storage.setItem(collectionKey, exportJSON());
    } catch {
      temporary = true;
    }
  }
  function toggle(id, kind) {
    if (!known.has(id) || !Object.hasOwn(markNames, kind)) throw new Error('无效的镜头或分类');
    read();
    if (marks.get(id) === kind) marks.delete(id);
    else marks.set(id, kind);
    save();
    return marks.get(id);
  }
  function importJSON(json) {
    const incoming = decode(json);
    const items = [...incoming].filter(([id]) => known.has(id));
    if (!items.length) throw new Error('清单里没有当前镜头库可用的镜头');
    read();
    for (const [id, kind] of items) marks.set(id, kind);
    save();
    return { count: items.length, skipped: incoming.size - items.length };
  }
  // Seed only a browser that has never saved a collection. Even an empty
  // saved list is intentional and must survive a later visit to a starter link.
  function startOwned(ids) {
    if (
      !ids.length ||
      ids.length > known.size ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => known.has(id))
    )
      return false;
    read();
    if (marks.size) return false;
    if (!temporary) {
      try {
        if (storage.getItem(collectionKey) !== null) return false;
      } catch {
        temporary = true;
      }
    }
    for (const id of ids) marks.set(id, 'owned');
    save();
    return true;
  }
  read();
  return {
    toggle,
    read,
    exportJSON,
    importJSON,
    startOwned,
    get temporary() {
      return temporary;
    },
    status: (id) => marks.get(id),
    count: (kind) => lenses.filter((l) => marks.has(l.id) && (!kind || marks.get(l.id) === kind)).length,
  };
}
