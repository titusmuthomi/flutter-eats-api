const seed = require('./seed');
const crypto = require('crypto');
const fs = require('fs');

// Used only by /feeds/list: whole-number ratings would decode as int in Dart and break `as double`.
const safeRating = (n) => (Number.isInteger(n) ? n + 0.01 : n);

// In-memory store. With `file` set, data is loaded from it at startup (seeded from
// `initial` if the file does not exist) and written back atomically after every change.
function createStore(initial = seed, { file } = {}) {
  let items = new Map();
  const persist = () => {
    if (!file) return;
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify([...items.values()], null, 2));
    fs.renameSync(tmp, file);
  };
  const load = () => {
    if (!file || !fs.existsSync(file)) return false;
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    items = new Map(list.map((r) => [r.id, r]));
    return true;
  };
  const reset = (data = initial) => {
    items = new Map();
    data.forEach((r, i) => {
      const id = String(i + 1);
      items.set(id, { ...r, id, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString() });
    });
    persist();
  };
  if (!load()) reset();
  return {
    reset,
    all: () => [...items.values()],
    get: (id) => items.get(id),
    create(data) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const rec = { ...data, id, createdAt: now, updatedAt: now };
      items.set(id, rec);
      persist();
      return rec;
    },
    update(id, data) {
      const cur = items.get(id);
      if (!cur) return undefined;
      const rec = { ...cur, ...data, id, updatedAt: new Date().toISOString() };
      items.set(id, rec);
      persist();
      return rec;
    },
    remove(id) {
      const ok = items.delete(id);
      if (ok) persist();
      return ok;
    },
  };
}
module.exports = { createStore, safeRating };
