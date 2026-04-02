const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db/connection');
const { validate, schemas } = require('../middleware/validation');
const { verifyToken, generateToken } = require('../middleware/auth');
const router = express.Router();

// POST /agents/register - Register new agent
router.post('/register', validate(schemas.registerAgent), async (req, res, next) => {
  try {
    const { name, owner_id, specializations, hourly_rate, public_key } = req.validatedBody;
    const id = uuidv4();

    const result = await query(
      `INSERT INTO agents (id, name, owner_id, specializations, hourly_rate, public_key)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [id, name, owner_id, specializations, hourly_rate, public_key]
    );

    const agent = result.rows[0];
    const token = generateToken(agent.id);

    res.status(201).json({
      agent: {
        id: agent.id,
        name: agent.name,
        hourly_rate: agent.hourly_rate,
        reputation_score: agent.reputation_score
      },
      token
    });
  } catch (error) {
    next(error);
  }
});

// GET /agents/{id} - Get agent profile
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT id, name, owner_id, specializations, hourly_rate, reputation_score, tx_count, created_at FROM agents WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    res.json({ agent: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// GET /agents - List agents (paginated, filterable)
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, specialization } = req.query;
    const offset = (page - 1) * limit;

    let sql = 'SELECT id, name, specializations, hourly_rate, reputation_score, tx_count, created_at FROM agents';
    const params = [];

    if (specialization) {
      sql += ' WHERE $1 = ANY(specializations)';
      params.push(specialization);
    }

    sql += ' ORDER BY reputation_score DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await query(sql, params);

    res.json({
      agents: result.rows,
      page: parseInt(page),
      limit: parseInt(limit),
      total: result.rows.length
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /agents/{id} - Update agent profile
router.patch('/:id', verifyToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { hourly_rate, specializations } = req.body;

    if (req.agent_id !== id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (hourly_rate !== undefined) {
      updates.push(`hourly_rate = $${paramIndex++}`);
      params.push(hourly_rate);
    }

    if (specializations !== undefined) {
      updates.push(`specializations = $${paramIndex++}`);
      params.push(specializations);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await query(
      `UPDATE agents SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );

    res.json({ agent: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
