const express = require('express');
const { query } = require('../db/connection');
const router = express.Router();

// GET /health - Service health check
router.get('/health', async (req, res) => {
  try {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

// GET /status - Detailed status with DB and blockchain connectivity
router.get('/status', async (req, res) => {
  try {
    // Test database connectivity
    const dbResult = await query('SELECT NOW()');
    const dbStatus = dbResult.rows.length > 0 ? 'connected' : 'disconnected';

    // TODO: Add Polygon connectivity check
    const polygonStatus = 'pending';

    res.json({
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus
      },
      blockchain: {
        status: polygonStatus,
        network: 'Polygon Mumbai'
      }
    });
  } catch (error) {
    res.status(500).json({
      timestamp: new Date().toISOString(),
      database: { status: 'error', message: error.message }
    });
  }
});

module.exports = router;
