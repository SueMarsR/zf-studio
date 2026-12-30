import test from 'node:test';
import assert from 'node:assert/strict';
import { collectionKey, createCollection } from '../src/collection.js';
const lenses = ['85', 'leica-35-silver', 'leica-35-black'].map((id) => ({ id }));
test('Starter lists are opt-in, valid and never replace an existing or intentionally cleared list', () => {
  const store = memory();
  const first = createCollection(lenses, store);
  assert.equal(first.startOwned(['85', 'bad']), false);
  assert.equal(first.startOwned(['85', '85']), false);
  assert.equal(first.startOwned(['85']), true);
  assert.equal(first.status('85'), 'owned');
  first.toggle('85', 'wanted');
  assert.equal(createCollection(lenses, store).startOwned(['85']), false);
  first.toggle('85', 'wanted');
  const cleared = createCollection(lenses, store);
  assert.equal(cleared.count(), 0);
  assert.equal(cleared.startOwned(['85']), false);
});
function memory(initial = null) {
  let data = initial;
  return {
    getItem: () => data,
    setItem: (key, value) => {
      assert.equal(key, collectionKey);
      data = value;
    },
  };
}

test('Favorites start empty and move between mutually exclusive states across reloads and tabs', () => {
  const store = memory();
  const one = createCollection(lenses, store);
  const two = createCollection(lenses, store);
  assert.equal(one.count(), 0);
  one.toggle('85', 'wanted');
  two.toggle('leica-35-silver', 'owned');
  one.read();
  assert.equal(one.status('leica-35-black'), undefined);
  assert.equal(one.count(), 2);
  one.toggle('85', 'owned');
  assert.equal(one.count('wanted'), 0);
  assert.equal(createCollection(lenses, store).count('owned'), 2);
  two.toggle('85', 'owned');
  assert.equal(two.count(), 1);
  assert.equal(createCollection(lenses, store).status('85'), undefined);
  assert.throws(() => one.toggle('85', 'other'));
  assert.throws(() => one.toggle('missing', 'owned'));
});

test('Import merges valid data, ignores unknown IDs, and rejects invalid files atomically', () => {
  const saved = createCollection(lenses, memory());
  saved.toggle('leica-35-black', 'owned');
  saved.toggle('85', 'owned');
  const backup = (owned, wanted) => JSON.stringify({ format: collectionKey, owned, wanted });
  for (const file of [
    'broken',
    '{}',
    backup(['85'], ['85']),
    backup(['85'], ['<bad>']),
    backup([], []),
  ]) {
    const keep = saved.exportJSON();
    assert.throws(() => saved.importJSON(file));
    assert.equal(saved.exportJSON(), keep);
  }
  assert.deepEqual(saved.importJSON(backup(['leica-35-silver', 'missing'], ['85'])), {
    count: 2,
    skipped: 1,
  });
  assert.equal(saved.count('owned'), 2);
  assert.equal(saved.status('85'), 'wanted');
  const restored = createCollection(lenses, memory());
  restored.importJSON(saved.exportJSON());
  assert.deepEqual(JSON.parse(restored.exportJSON()), JSON.parse(saved.exportJSON()));
});

test('When local storage is blocked, full or corrupt, in-memory edits and export still work', () => {
  const fail = () => {
    throw new Error('Unavailable');
  };
  const corrupt = memory('corrupt');
  for (const storage of [null, { getItem: fail }, { getItem: () => null, setItem: fail }, corrupt]) {
    const c = createCollection(lenses, storage);
    c.toggle('85', 'wanted');
    c.toggle('leica-35-silver', 'owned');
    assert.equal(c.temporary, true);
    assert.equal(c.count(), 2);
    assert.deepEqual(JSON.parse(c.exportJSON()).wanted, ['85']);
  }
  assert.equal(corrupt.getItem(), 'corrupt');
});
