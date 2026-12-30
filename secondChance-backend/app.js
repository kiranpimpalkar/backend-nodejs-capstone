require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const pinoHttp = require('pino-http');
const logger = require('./logger');
const { connectToDatabase, closeDatabase } = require('./models/db');
const secondChanceItemsRoutes = require('./routes/secondChanceItemsRoutes');
const searchRoutes = require('./routes/searchRoutes');
const authRoutes = require('./routes/authRoutes');
const { notFoundMiddleware, errorMiddleware } = require('./middleware/errorMiddleware');

const DEFAULT_PORT = 3060;
const DEFAULT_CORS_ORIGINS = ['http://localhost:5173', 'http://localhost:8080'];

/**
 * Parses allowed CORS origins from environment variable or safe local defaults.
 * @returns {Array<string>}
 */
function resolveCorsOrigins() {
  const configured = process.env.CORS_ORIGIN;
  if (!configured) {
    return DEFAULT_CORS_ORIGINS;
  }
  return configured
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Creates and configures the Express application instance.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();
  const allowedOrigins = resolveCorsOrigins();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(pinoHttp({ logger }));

  // Serve item images statically
  app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

  // Root status endpoint
  app.get('/', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'secondchance-backend',
      endpoints: [
        'GET /health',
        'GET /api/secondchance/items',
        'GET /api/secondchance/items/:id',
        'GET /api/secondchance/search',
        'POST /api/secondchance/auth/register',
        'POST /api/secondchance/auth/login',
        'PUT /api/secondchance/auth/update',
        'POST /api/auth/register',
        'POST /api/auth/login',
        'PUT /api/auth/update',
      ],
    });
  });

  // Health probe for Docker and orchestrators
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'secondchance-backend' });
  });

  // Core SecondChance REST API routes
  app.use('/api/secondchance/items', secondChanceItemsRoutes);
  app.use('/api/secondchance/search', searchRoutes);
  app.use('/api/secondchance/auth', authRoutes);
  // Alias supporting /api/auth/* routes alongside /api/secondchance/auth/*
  app.use('/api/auth', authRoutes);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

const app = createApp();

/**
 * Starts the HTTP server after establishing the database connection and
 * registers graceful shutdown handlers.
 */
async function startServer() {
  const port = Number(process.env.PORT) || DEFAULT_PORT;

  try {
    await connectToDatabase();
    const server = app.listen(port, () => {
      logger.info({ port }, 'SecondChance backend server listening');
    });

    const shutdown = async (signal) => {
      logger.info({ signal }, 'Shutting down server gracefully');
      server.close(async () => {
        await closeDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start SecondChance backend');
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.createApp = createApp;
