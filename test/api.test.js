const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../app');
const { createStore } = require('../store');
const { loadConfig } = require('../config');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { rateLimiter } = require('../middleware');

let server, base;
const store = createStore();
before(async () => {
  server = createApp(store, { ...loadConfig({}), logRequests: false, rateLimitMax: 0 }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => store.reset());

const call = async (path, opts = {}) => {
  const res = await fetch(base + path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const text = await res.text();
  return { res, body: text ? JSON.parse(text) : null };
};
const valid = { name: 'Test Dish', image: 'https://example.com/a.jpg', totalTime: '15 min', rating: 4.5 };

test('health', async () => {
  const { res, body } = await call('/health');
  assert.equal(res.status, 200);
  assert.equal(body.status, 'ok');
});

test('feeds/list keeps the Flutter shape', async () => {
  const { body } = await call('/feeds/list?q=chicken');
  assert.ok(body.feed.length >= 6);
  for (const item of body.feed) {
    const d = item.content.details;
    assert.equal(typeof d.name, 'string');
    assert.equal(typeof d.images[0].hostedLargeUrl, 'string');
    assert.equal(typeof d.totalTime, 'string');
    assert.equal(typeof d.rating, 'number');
    assert.ok(!Number.isInteger(d.rating));
  }
});

test('feeds/list never emits whole-number ratings', async () => {
  await call('/recipes', { method: 'POST', body: { ...valid, rating: 5 } });
  const { body } = await call('/feeds/list?q=test dish');
  assert.ok(!Number.isInteger(body.feed[0].content.details.rating));
});

test('list with pagination', async () => {
  const { body } = await call('/recipes?limit=5&page=2');
  assert.equal(body.data.length, 5);
  assert.deepEqual(body.meta, { total: 20, page: 2, limit: 5, pages: 4 });
});

test('search, filter and sort', async () => {
  let { body } = await call('/recipes?q=lemon&limit=100');
  assert.ok(body.data.length >= 2);
  ({ body } = await call('/recipes?category=dessert&minRating=4.5&limit=100'));
  assert.ok(body.data.every((r) => r.category === 'dessert' && r.rating >= 4.5));
  ({ body } = await call('/recipes?maxTime=20&limit=100'));
  assert.ok(body.data.length > 0);
  ({ body } = await call('/recipes?sort=-rating&limit=3'));
  assert.ok(body.data[0].rating >= body.data[1].rating);
});

test('bad query params give 400', async () => {
  for (const q of ['limit=0', 'page=abc', 'sort=bogus', 'minRating=x', 'maxTime=y']) {
    const { res, body } = await call('/recipes?' + q);
    assert.equal(res.status, 400, q);
    assert.ok(body.error.message);
  }
});

test('CRUD lifecycle', async () => {
  let { res, body } = await call('/recipes', { method: 'POST', body: valid });
  assert.equal(res.status, 201);
  assert.match(res.headers.get('location'), /^\/recipes\//);
  const id = body.id;
  assert.equal(body.category, 'uncategorized');

  ({ res, body } = await call(`/recipes/${id}`));
  assert.equal(body.name, 'Test Dish');

  ({ res, body } = await call(`/recipes/${id}`, { method: 'PATCH', body: { rating: 3.5 } }));
  assert.equal(body.rating, 3.5);
  assert.equal(body.name, 'Test Dish');

  ({ res, body } = await call(`/recipes/${id}`, { method: 'PUT', body: { ...valid, name: 'Renamed' } }));
  assert.equal(body.name, 'Renamed');

  ({ res } = await call(`/recipes/${id}`, { method: 'DELETE' }));
  assert.equal(res.status, 204);
  ({ res } = await call(`/recipes/${id}`));
  assert.equal(res.status, 404);
});

test('validation errors', async () => {
  let { res, body } = await call('/recipes', { method: 'POST', body: { name: '', rating: 9, extra: 1 } });
  assert.equal(res.status, 400);
  assert.ok(body.error.details.length >= 4);
  ({ res } = await call('/recipes/1', { method: 'PATCH', body: {} }));
  assert.equal(res.status, 400);
  ({ res } = await call('/recipes', { method: 'POST', body: '[1]' }));
  assert.equal(res.status, 400);
});

test('error handling: malformed JSON, unknown ids and routes', async () => {
  let { res, body } = await call('/recipes', { method: 'POST', body: '{bad' });
  assert.equal(res.status, 400);
  assert.equal(body.error.message, 'Invalid JSON body');
  ({ res } = await call('/recipes/nope', { method: 'PUT', body: valid }));
  assert.equal(res.status, 404);
  ({ res } = await call('/recipes/nope', { method: 'DELETE' }));
  assert.equal(res.status, 404);
  ({ res, body } = await call('/nothing'));
  assert.equal(res.status, 404);
  assert.equal(body.error.status, 404);
});

test('CORS headers and preflight', async () => {
  const { res } = await call('/recipes', { method: 'OPTIONS' });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.match(res.headers.get('access-control-allow-methods'), /DELETE/);
});

test('openapi document is served', async () => {
  const { res, body } = await call('/openapi.json');
  assert.equal(res.status, 200);
  assert.equal(body.openapi, '3.0.3');
  assert.ok(body.paths['/recipes/{id}']);
});

test('file persistence survives a restart', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'eats-')), 'data.json');
  const a = createStore(undefined, { file });
  const rec = a.create({ ...valid, category: 'x', ingredients: [] });
  a.remove('1');
  const b = createStore(undefined, { file });
  assert.ok(b.get(rec.id));
  assert.equal(b.get('1'), undefined);
  assert.equal(b.all().length, 20);
  fs.rmSync(path.dirname(file), { recursive: true });
});

test('config reads env with defaults', () => {
  const d = loadConfig({});
  assert.equal(d.port, 3000);
  assert.equal(d.rateLimitMax, 100);
  const c = loadConfig({ PORT: '8080', DATA_FILE: 'x.json', RATE_LIMIT_MAX: '5', LOG_REQUESTS: 'false' });
  assert.deepEqual([c.port, c.dataFile, c.rateLimitMax, c.logRequests], [8080, 'x.json', 5, false]);
});

test('rate limiter returns 429 with headers after the limit', async () => {
  const express = require('express');
  const app = express();
  app.use(rateLimiter({ max: 2, windowMs: 60000 }));
  app.get('/', (req, res) => res.send('ok'));
  const s = app.listen(0);
  await new Promise((r) => s.once('listening', r));
  const url = `http://127.0.0.1:${s.address().port}/`;
  const codes = [];
  let last;
  for (let i = 0; i < 3; i++) { last = await fetch(url); codes.push(last.status); }
  s.close();
  assert.deepEqual(codes, [200, 200, 429]);
  assert.ok(last.headers.get('retry-after'));
  assert.equal(last.headers.get('x-ratelimit-remaining'), '0');
});

test('PUT/PATCH reject unknown ids before validating and 404 on missing', async () => {
  const { res } = await call('/recipes/zzz', { method: 'PATCH', body: { rating: 1.5 } });
  assert.equal(res.status, 404);
});
