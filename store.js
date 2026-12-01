const seed = require('./seed');
const crypto = require('crypto');

// Used only by /feeds/list: whole-number ratings would decode as int in Dart and break `as double`.
const safeRating = (n) => (Number.isInteger(n) ? n + 0.01 : n);

function createStore(initial = seed) {
  let items = new Map();
  const reset = (data = initial) => {
    items = new Map();
    data.forEach((r, i) => {
      const id = String(i + 1);
      items.set(id, { ...r, id, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString() });
    });
  };
  reset();
  return {
    reset,
    all: () => [...items.values()],
    get: (id) => items.get(id),
    create(data) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const rec = { ...data, id, createdAt: now, updatedAt: now };
      items.set(id, rec);
      return rec;
    },
    update(id, data) {
      const cur = items.get(id);
      if (!cur) return undefined;
      const rec = { ...cur, ...data, id, updatedAt: new Date().toISOString() };
      items.set(id, rec);
      return rec;
    },
    remove: (id) => items.delete(id),
  };
}
module.exports = { createStore, safeRating };
