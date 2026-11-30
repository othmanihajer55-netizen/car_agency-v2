const mongoose = require('mongoose');
const config = require('./config');
const { connectDB } = require('./db');
const { createApp } = require('./app');

async function start() {
  await connectDB(config.mongoUrl);
  const server = createApp().listen(config.port, () => {
    console.log(`Roadify API listening on port ${config.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start the API:', err);
  process.exit(1);
});
