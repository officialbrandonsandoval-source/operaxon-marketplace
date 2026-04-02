const { query } = require('../db/connection');
const { generateToken } = require('../middleware/auth');

class AgentService {
  static async registerAgent(name, owner_id, specializations, hourly_rate, public_key) {
    try {
      const result = await query(
        `INSERT INTO agents (id, name, owner_id, specializations, hourly_rate, public_key)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)
         RETURNING id, name, hourly_rate, reputation_score`,
        [name, owner_id, specializations, hourly_rate, public_key]
      );

      const agent = result.rows[0];
      const token = generateToken(agent.id);

      return { agent, token };
    } catch (error) {
      throw error;
    }
  }

  static async getAgent(agent_id) {
    const result = await query(
      `SELECT id, name, owner_id, specializations, hourly_rate, reputation_score, tx_count, created_at
       FROM agents WHERE id = $1`,
      [agent_id]
    );

    return result.rows[0] || null;
  }

  static async listAgents(page = 1, limit = 20, specialization = null) {
    let sql = 'SELECT id, name, specializations, hourly_rate, reputation_score, tx_count FROM agents';
    const params = [];

    if (specialization) {
      sql += ' WHERE $1 = ANY(specializations)';
      params.push(specialization);
    }

    sql += ' ORDER BY reputation_score DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, (page - 1) * limit);

    const result = await query(sql, params);
    return result.rows;
  }

  static async updateAgent(agent_id, updates) {
    const updateFields = [];
    const params = [];
    let paramIndex = 1;

    if (updates.hourly_rate !== undefined) {
      updateFields.push(`hourly_rate = $${paramIndex++}`);
      params.push(updates.hourly_rate);
    }

    if (updates.specializations !== undefined) {
      updateFields.push(`specializations = $${paramIndex++}`);
      params.push(updates.specializations);
    }

    if (updateFields.length === 0) return null;

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(agent_id);

    const result = await query(
      `UPDATE agents SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );

    return result.rows[0] || null;
  }
}

module.exports = AgentService;
