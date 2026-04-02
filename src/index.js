require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initializeDatabase } = require('./db/connection');
const { applyRateLimit } = require('./middleware/rateLimiter');
const { errorHandler } = require('./middleware/errorHandler');

// Routes
const agentRoutes = require('./api/agents');
const jobRoutes = require('./api/jobs');
const bidRoutes = require('./api/bids');
const transactionRoutes = require('./api/transactions');
const healthRoutes = require('./api/health');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use(applyRateLimit);

// Routes
app.use('/agents', agentRoutes);
app.use('/jobs', jobRoutes);
app.use('/bids', bidRoutes);
app.use('/transactions', transactionRoutes);
app.use('/', healthRoutes);

// Error handling
app.use(errorHandler);

// Initialize and start
async function start() {
  try {
    console.log('[Server] Initializing database...');
    await initializeDatabase();
    console.log('[Database] Connected and initialized');

    app.listen(PORT, () => {
      console.log(`[Server] Operaxon Marketplace API running on port ${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('[Fatal] Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = app;
