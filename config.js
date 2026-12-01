// Runtime configuration, read from environment variables.
const int = (v, d) => (v !== undefined && v !== '' && Number.isInteger(Number(v)) ? Number(v) : d);

function loadConfig(env = process.env) {
  return {
    port: int(env.PORT, 3000),
    dataFile: env.DATA_FILE || '',              // JSON file for persistence; empty = in-memory only
    rateLimitMax: int(env.RATE_LIMIT_MAX, 100), // requests per window per client IP; 0 disables
    rateLimitWindowMs: int(env.RATE_LIMIT_WINDOW_MS, 60000),
    logRequests: env.LOG_REQUESTS !== 'false',  // set LOG_REQUESTS=false to silence
    bodyLimit: env.BODY_LIMIT || '100kb',
  };
}
module.exports = { loadConfig };
