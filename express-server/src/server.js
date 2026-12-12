const app = require('./app');
const { connectDatabase } = require('./config/database');
const { port } = require('./config/env');

async function start() {
  await connectDatabase();
  const server = app.listen(port, () => console.info(`Daily Tracker API listening on port ${port}`));
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start API:', error.message);
  process.exit(1);
});
