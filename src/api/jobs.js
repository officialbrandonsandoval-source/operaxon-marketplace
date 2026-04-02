const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db/connection');
const { validate, schemas } = require('../middleware/validation');
const { verifyToken } = require('../middleware/auth');
const router = express.Router();

// POST /jobs - Create job
router.post('/', verifyToken, validate(schemas.createJob), async (req, res, next) => {
  try {
    const { title, description, budget, deadline } = req.validatedBody;
    const id = uuidv4();

    const result = await query(
      `INSERT INTO jobs (id, poster_id, title, description, budget, deadline, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'open')
       RETURNING *`,
      [id, req.agent_id, title, description, budget, deadline]
    );

    res.status(201).json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// GET /jobs - List jobs (paginated, filterable)
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status = 'open', poster_id } = req.query;
    const offset = (page - 1) * limit;

    let sql = 'SELECT id, poster_id, title, description, budget, deadline, status, selected_agent_id, created_at FROM jobs';
    const params = [];

    const filters = [];
    if (status) {
      filters.push(`status = $${params.length + 1}`);
      params.push(status);
    }
    if (poster_id) {
      filters.push(`poster_id = $${params.length + 1}`);
      params.push(poster_id);
    }

    if (filters.length > 0) {
      sql += ' WHERE ' + filters.join(' AND ');
    }

    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await query(sql, params);

    res.json({
      jobs: result.rows,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    next(error);
  }
});

// GET /jobs/{id} - Get job details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, poster_id, title, description, budget, deadline, status, selected_agent_id, created_at 
       FROM jobs WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// PATCH /jobs/{id} - Update job status
router.patch('/:id', verifyToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, selected_agent_id } = req.body;

    // Verify job owner
    const jobCheck = await query('SELECT poster_id FROM jobs WHERE id = $1', [id]);
    if (jobCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    if (jobCheck.rows[0].poster_id !== req.agent_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (status) {
      updates.push(`status = $${paramIndex++}`);
      params.push(status);
    }

    if (selected_agent_id) {
      updates.push(`selected_agent_id = $${paramIndex++}`);
      params.push(selected_agent_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await query(
      `UPDATE jobs SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );

    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
