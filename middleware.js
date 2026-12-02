// Request logging and fixed-window rate limiting (no external dependencies).

function requestLogger(log = console.log) {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
    });
    next();
  };
}

function rateLimiter({ max, windowMs }) {
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  }, windowMs);
  timer.unref();
  const mw = (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    let e = hits.get(key);
    if (!e || e.reset <= now) { e = { count: 0, reset: now + windowMs }; hits.set(key, e); }
    e.count += 1;
    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(Math.max(0, max - e.count)));
    res.set('X-RateLimit-Reset', String(Math.ceil(e.reset / 1000)));
    if (e.count > max) {
      const retry = Math.ceil((e.reset - now) / 1000);
      res.set('Retry-After', String(retry));
      return res.status(429).json({ error: { status: 429, message: 'Too many requests' } });
    }
    next();
  };
  return mw;
}
module.exports = { requestLogger, rateLimiter };
