const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabase } = require('./utils/seed');
const serviceRoutes = require('./routes/serviceRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const agentRoutes = require('./routes/agentRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

dotenv.config();

const app = express();

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173'];

app.use(
  cors({
    origin: allowedOrigins,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'cloudpulse-api',
    databaseMode: app.locals.dbMode || 'uninitialized',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/services', serviceRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/agent', agentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer({ port } = {}) {
  const listenPort = port ?? (process.env.PORT || 5000);
  const { mode } = await connectDB();
  app.locals.dbMode = mode;

  await seedDatabase({ force: false });

  const server = app.listen(listenPort, () => {
    console.log(
      `CloudPulse API listening on port ${server.address().port} (db mode: ${mode})`
    );
  });

  // Graceful shutdown only for real runs — tests boot with an explicit
  // port and close the server themselves, without signal handlers/exit.
  if (require.main === module || port === undefined) {
    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB().catch(() => {});
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  }

  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start CloudPulse server:', err);
    process.exit(1);
  });
}

module.exports = app;
module.exports.startServer = startServer;
