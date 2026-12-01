const express = require('express');
const { createStore, safeRating } = require('./store');
const { validateRecipe } = require('./validate');
const { requestLogger, rateLimiter } = require('./middleware');
const { loadConfig } = require('./config');
const openapi = require('./openapi');

class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}

// Mirrors the Yummly (RapidAPI) feed item shape the Flutter app parses.
const toFeedItem = (r) => ({
  content: {
    details: {
      name: r.name,
      images: [{ hostedLargeUrl: r.image }],
      rating: safeRating(r.rating),
      totalTime: r.totalTime,
    },
  },
});

const SORTS = ['name', 'rating', 'totalTime', 'createdAt'];

// Parse "45 min", "1 hr", "2 hr 30 min" into minutes (for maxTime filter / sorting).
function minutes(t) {
  let m = 0;
  const h = /(\d+(?:\.\d+)?)\s*h/i.exec(t); if (h) m += parseFloat(h[1]) * 60;
  const mi = /(\d+)\s*m/i.exec(t); if (mi) m += parseInt(mi[1], 10);
  return m;
}

function intParam(v, def, min, max, name) {
  if (v === undefined) return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${name} must be an integer between ${min} and ${max}`);
  return n;
}

function query(list, q) {
  let out = list;
  const text = (q.q || '').toString().toLowerCase();
  if (text) out = out.filter((r) => r.name.toLowerCase().includes(text) || r.ingredients.some((i) => i.toLowerCase().includes(text)));
  if (q.category) out = out.filter((r) => r.category === q.category.toString().toLowerCase());
  if (q.minRating !== undefined) {
    const n = Number(q.minRating);
    if (Number.isNaN(n)) throw new HttpError(400, 'minRating must be a number');
    out = out.filter((r) => r.rating >= n);
  }
  if (q.maxTime !== undefined) {
    const n = Number(q.maxTime);
    if (Number.isNaN(n)) throw new HttpError(400, 'maxTime must be a number of minutes');
    out = out.filter((r) => minutes(r.totalTime) <= n);
  }
  if (q.sort) {
    const desc = q.sort.toString().startsWith('-');
    const key = q.sort.toString().replace(/^-/, '');
    if (!SORTS.includes(key)) throw new HttpError(400, `sort must be one of: ${SORTS.join(', ')} (prefix with - for descending)`);
    const val = (r) => (key === 'totalTime' ? minutes(r.totalTime) : r[key]);
    out = [...out].sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * (desc ? -1 : 1));
  }
  return out;
}

function createApp(store = createStore(), config = loadConfig({})) {
  const app = express();
  app.disable('x-powered-by');
  if (config.logRequests) app.use(requestLogger());
  if (config.rateLimitMax > 0) app.use(rateLimiter({ max: config.rateLimitMax, windowMs: config.rateLimitWindowMs }));

  // CORS
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, x-rapidapi-key, x-rapidapi-host, useQueryString');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: config.bodyLimit }));

  app.get('/openapi.json', (req, res) => res.json(openapi));

  app.get('/health', (req, res) => res.json({ status: 'ok', recipes: store.all().length }));

  // Compatibility endpoint for the Flutter app.
  app.get('/feeds/list', (req, res) => {
    const items = query(store.all(), { q: req.query.q, sort: req.query.sort });
    const limit = intParam(req.query.limit, items.length || 1, 1, 1000, 'limit');
    res.json({ feed: items.slice(0, limit).map(toFeedItem) });
  });

  app.get('/recipes', (req, res) => {
    const items = query(store.all(), req.query);
    const limit = intParam(req.query.limit, 10, 1, 100, 'limit');
    const page = intParam(req.query.page, 1, 1, 1e6, 'page');
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    res.json({ data: items.slice((page - 1) * limit, page * limit), meta: { total, page, limit, pages } });
  });

  app.get('/recipes/:id', (req, res) => {
    const r = store.get(req.params.id);
    if (!r) throw new HttpError(404, 'Recipe not found');
    res.json(r);
  });

  app.post('/recipes', (req, res) => {
    const { errors, value } = validateRecipe(req.body);
    if (errors.length) throw new HttpError(400, 'Validation failed', errors);
    const rec = store.create(value);
    res.status(201).set('Location', `/recipes/${rec.id}`).json(rec);
  });

  const update = (partial) => (req, res) => {
    if (!store.get(req.params.id)) throw new HttpError(404, 'Recipe not found');
    const { errors, value } = validateRecipe(req.body, { partial });
    if (errors.length) throw new HttpError(400, 'Validation failed', errors);
    res.json(store.update(req.params.id, value));
  };
  app.put('/recipes/:id', update(false));
  app.patch('/recipes/:id', update(true));

  app.delete('/recipes/:id', (req, res) => {
    if (!store.remove(req.params.id)) throw new HttpError(404, 'Recipe not found');
    res.sendStatus(204);
  });

  app.use((req, res, next) => next(new HttpError(404, `Route not found: ${req.method} ${req.path}`)));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    let status = err.status || 500;
    let message = err.message;
    if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON body'; }
    else if (err.type === 'entity.too.large') { status = 413; message = 'Body too large'; }
    else if (status === 500) { console.error(err); message = 'Internal server error'; }
    res.status(status).json({ error: { status, message, ...(err.details ? { details: err.details } : {}) } });
  });

  return app;
}
module.exports = { createApp };
