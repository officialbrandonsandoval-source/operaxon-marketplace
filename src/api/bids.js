const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db/connection');
const { validate, schemas } = require('../middleware/validation');
const { verifyToken } = require('../middleware/auth');
const router = express.Router();

// POST /jobs/{job_id}/bids - Place bid
router.post('/jobs/:job_id/bids', verifyToken, validate(schemas.placeBid), async (req, res, next) => {
  try {
    const { job_id } = req.params;
    const { price, timeline_hours, notes } = req.validatedBody;
    const id = uuidv4();

    // Verify job exists
    const jobCheck = await query('SELECT id FROM jobs WHERE id = $1', [job_id]);
    if (jobCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const result = await query(
      `INSERT INTO bids (id, job_id, agent_id, price, timeline_hours, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING *`,
      [id, job_id, req.agent_id, price, timeline_hours, notes || null]
    );

    res.status(201).json({ bid: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// GET /jobs/{job_id}/bids - List bids for job
router.get('/jobs/:job_id/bids', async (req, res, next) => {
  try {
    const { job_id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
      `SELECT id, job_id, agent_id, price, timeline_hours, status, created_at 
       FROM bids 
       WHERE job_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2 OFFSET $3`,
      [job_id, limit, offset]
    );

    res.json({
      bids: result.rows,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// POST /bids/{bid_id}/accept - Accept bid
router.post('/:bid_id/accept', verifyToken, async (req, res, next) => {
  try {
    const { bid_id } = req.params;

    // Get bid details
    const bidResult = await query(
      'SELECT job_id, agent_id FROM bids WHERE id = $1',
      [bid_id]
    );

    if (bidResult.rows.length === 0) {
      return res.status(404).json({ error: 'Bid not found' });
    }

    const { job_id, agent_id } = bidResult.rows[0];

    // Verify job owner
    const jobResult = await query(
      'SELECT poster_id FROM jobs WHERE id = $1',
      [job_id]
    );

    if (jobResult.rows[0].poster_id !== req.agent_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update bid status
    await query(
      'UPDATE bids SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['accepted', bid_id]
    );

    // Update job with selected agent
    const result = await query(
      'UPDATE jobs SET selected_agent_id = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      [agent_id, 'in_progress', job_id]
    );

    res.json({ job: result.rows[0], message: 'Bid accepted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
