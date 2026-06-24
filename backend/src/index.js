require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const config = require('./config');
const pool = require('./db/pool');
const { connectRedis } = require('./db/redis');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const { router: taskRoutes, projectTaskRouter } = require('./routes/taskRoutes');
const { setupWebSocket } = require('./websocket');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: config.corsOrigin, methods: ['GET', 'POST'] },
});

app.set('io', io);

app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 10000 : 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'unhealthy' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectId/tasks', projectTaskRouter);
app.use('/api/tasks', taskRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    if (!config.useInMemoryDb) {
      await pool.query('SELECT 1');
      console.log('PostgreSQL connected');
    }
  } catch (err) {
    console.error(
      'Cannot connect to PostgreSQL. Either:\n' +
      '  1. Set USE_INMEMORY_DB=true in .env (no install needed), or\n' +
      '  2. Start PostgreSQL: docker compose up postgres redis -d'
    );
    process.exit(1);
  }

  try {
    await connectRedis();
    setupWebSocket(io);

    server.listen(config.port, () => {
      console.log(`Server running on port ${config.port} [${config.nodeEnv}]`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = { app, server, io, start };
