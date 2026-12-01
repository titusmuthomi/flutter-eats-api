const { createApp } = require('./app');
const { createStore } = require('./store');
const { loadConfig } = require('./config');

const config = loadConfig();
const store = createStore(undefined, { file: config.dataFile || undefined });
const server = createApp(store, config).listen(config.port, () =>
  console.log(`Flutter Eats API listening on :${config.port}${config.dataFile ? ` (data: ${config.dataFile})` : ' (in-memory)'}`));

// Graceful shutdown for containers.
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
