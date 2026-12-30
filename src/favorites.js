import { icon } from './icons.js';
import { collectionKey, createCollection, markNames } from './collection.js';

const $ = (selector) => document.querySelector(selector);
const icons = { owned: 'bag', wanted: 'heart' };
const kinds = Object.keys(markNames);
const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

// Render from the live catalogue so a backup never supplies HTML, labels or URLs.
export function setupFavorites({ lenses, images, current, tryLens, notify }) {
  const collection = createCollection(lenses, storage());
  const box = $('#favoritesBox'),
    list = $('#savedLenses');
  let filter = 'owned';
  const notice = $('#collectionNotice');
  const privacy = () =>
    collection.temporary ? '浏览器无法保存，离开前请导出清单。' : '保存在当前浏览器，换设备可导出清单。';
  const actions = (lens) =>
    kinds
      .map(
        (kind) =>
          `<button data-mark="${kind}" data-item="${lens.id}" aria-pressed="${collection.status(lens.id) === kind}">${icon(icons[kind])}<span>${markNames[kind]}</span></button>`
      )
      .join('');

  function refresh() {
    const total = collection.count();
    $('#favoritesCount').textContent = total;
    $('#favoritesCount').hidden = !total;
    $('#favorites').classList.toggle('hasMarks', total > 0);
    $('#favorites').setAttribute('aria-label', '我的收藏，共 ' + total + ' 支镜头');
    const active = current();
    const quick = $('#markLens');
    // Preserve keyboard focus when changing the current lens's collection.
    if (quick.dataset.lens !== active.id) {
      quick.innerHTML = actions(active);
      quick.dataset.lens = active.id;
      quick.setAttribute('aria-label', active.name + ' 的收藏状态');
    } else {
      quick
        .querySelectorAll('[data-mark]')
        .forEach((button) =>
          button.setAttribute('aria-pressed', collection.status(active.id) === button.dataset.mark)
        );
    }
    for (const card of document.querySelectorAll('.lens[data-lens-id]')) {
      const state = collection.status(card.dataset.lensId);
      if (card.dataset.saved === state) continue;
      card.querySelector('.markBadge')?.remove();
      if (state) {
        card.dataset.saved = state;
        card.insertAdjacentHTML('beforeend', `<span class="markBadge">${icon(icons[state])}</span>`);
      } else delete card.dataset.saved;
      card.setAttribute('aria-label', card.title + (state ? '，' + markNames[state] : ''));
    }
    if (box.open) renderList();
  }
  function renderList() {
    const results = lenses.filter((lens) => filter === 'all' || collection.status(lens.id) === filter);
    for (const button of box.querySelectorAll('.collectionTabs [data-filter]')) {
      const kind = button.dataset.filter;
      button.setAttribute('aria-pressed', kind === filter);
      button.querySelector('b').textContent = kind === 'all' ? lenses.length : collection.count(kind);
    }
    $('#exportCollection').disabled = collection.count() === 0;
    notice.textContent = privacy();
    const previousScroll = list.scrollTop;
    list.replaceChildren();
    for (const lens of results) {
      const item = document.createElement('div');
      item.className = 'savedItem';
      const main = document.createElement('button');
      main.className = 'trySaved';
      main.dataset.try = lens.id;
      main.title = '试装 ' + lens.name;
      main.innerHTML = `<img alt="" src="${images.get(lens.id)}"><span><strong></strong><small></small></span>`;
      main.querySelector('strong').textContent = lens.name;
      main.querySelector('small').textContent = lens.mount + ' · ' + lens.weight + ' g';
      item.append(main);
      item.insertAdjacentHTML(
        'beforeend',
        `<div class="markActions" role="group">${actions(lens)}</div>`
      );
      item.lastElementChild.setAttribute('aria-label', lens.name);
      list.append(item);
    }
    list.scrollTop = previousScroll;
    if (!results.length) {
      list.innerHTML = `<div class="emptySaved">${icon(icons[filter])}<strong>${filter === 'wanted' ? '还没有想要的镜头' : '还没有标记已拥有的镜头'}</strong><button data-filter="all" class="text">从全部镜头中添加 ${icon('arrow')}</button></div>`;
    }
  }
  function mark(button) {
    const { item, mark } = button.dataset;
    const status = collection.toggle(item, mark);
    const message = status ? '已加入「' + markNames[status] + '」' : '已移出「' + markNames[mark] + '」';
    refresh();
    if (box.open) {
      const next =
        list.querySelector(`[data-item="${item}"][data-mark="${mark}"]`) ||
        box.querySelector(`[data-filter="${filter}"]`);
      next.focus({ preventScroll: true });
      notice.textContent = message + (collection.temporary ? '，' + privacy() : '');
    } else notify(message + (collection.temporary ? '，仅本次有效' : ''));
  }
  $('#markLens').addEventListener('click', (e) => {
    const button = e.target.closest('[data-mark]');
    if (button) mark(button);
  });
  $('#favorites').addEventListener('click', () => {
    filter =
      collection.status(current().id) ??
      (collection.count('owned') ? 'owned' : collection.count('wanted') ? 'wanted' : 'all');
    renderList();
    list.scrollTop = 0;
    box.showModal();
  });
  box.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.mark) mark(button);
    if (d.filter) {
      filter = d.filter;
      renderList();
      list.scrollTop = 0;
      box.querySelector(`[data-filter="${filter}"]`).focus({ preventScroll: true });
    }
    if (d.try) {
      box.close();
      tryLens(lenses.find((l) => l.id === d.try));
    }
  });
  $('#exportCollection').addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([collection.exportJSON()], { type: 'application/json' }));
    link.download = 'Zf-Studio-收藏.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
  $('#importCollection').addEventListener('click', () => $('#collectionFile').click());
  $('#collectionFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      if (file.size > 256 * 1024) throw new Error('文件过大，请选择导出的 JSON 清单');
      const { count, skipped } = collection.importJSON(await file.text());
      filter = collection.count('owned') ? 'owned' : 'wanted';
      refresh();
      list.scrollTop = 0;
      notice.textContent =
        '已合并 ' +
        count +
        ' 支镜头' +
        (skipped ? '，跳过 ' + skipped + ' 支未知镜头' : '') +
        (collection.temporary ? '，' + privacy() : '');
    } catch (error) {
      notice.textContent = error instanceof SyntaxError ? '请选择有效的 JSON 清单' : error.message;
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key === collectionKey || e.key === null) {
      collection.read();
      refresh();
    }
  });
  // A starter link carries only catalogue IDs in a URL fragment, never in
  // the HTTP request. Remove the fragment before a user copies this address.
  function startFromLink() {
    if (!location.hash.startsWith('#owned=')) return;
    const ids = new URLSearchParams(location.hash.slice(1)).get('owned').split(',');
    try {
      history.replaceState(history.state, '', location.href.split('#')[0]);
    } catch {
      /* Local file browsers may not allow history changes. */
    }
    if (collection.startOwned(ids)) {
      refresh();
      notify('已载入 ' + ids.length + ' 支已有镜头' + (collection.temporary ? '，仅本次有效' : ''));
    } else notify('收藏保持不变');
  }
  window.addEventListener('hashchange', startFromLink);
  startFromLink();
  return refresh;
}
