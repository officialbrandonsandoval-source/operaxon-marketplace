const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db/connection');
const { validate, schemas } = require('../middleware/validation');
const { verifyToken } = require('../middleware/auth');
const router = express.Router();

// POST /transactions/{job_id}/settle - Settle payment
router.post('/:job_id/settle', verifyToken, validate(schemas.createTransaction), async (req, res, next) => {
  try {
    const { job_id } = req.params;
    const { amount } = req.validatedBody;
    const id = uuidv4();

    // Get job details
    const jobResult = await query(
      'SELECT poster_id, selected_agent_id, budget FROM jobs WHERE id = $1',
      [job_id]
    );

    if (jobResult.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = jobResult.rows[0];

    // Verify buyer (job poster) or seller (selected agent)
    if (req.agent_id !== job.poster_id && req.agent_id !== job.selected_agent_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Create transaction
    const txResult = await query(
      `INSERT INTO transactions (id, job_id, buyer_id, seller_id, amount, status)
       VALUES ($1, $2, $3, $4, $5, 'pending')
       RETURNING *`,
      [id, job_id, job.poster_id, job.selected_agent_id, amount]
    );

    res.status(201).json({ 
      transaction: txResult.rows[0],
      message: 'Transaction created. Awaiting blockchain settlement.'
    });
  } catch (error) {
    next(error);
  }
});

// GET /transactions/{id} - Get transaction status
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, job_id, buyer_id, seller_id, amount, tx_hash, status, completed_at, created_at
       FROM transactions WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
