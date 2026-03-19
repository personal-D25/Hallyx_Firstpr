const pool = require('../config/db');

const RuleModel = {
  /**
   * Create a new rule for a step
   */
  async create({ step_id, condition, next_step_id, priority }) {
    const result = await pool.query(
      `INSERT INTO rules (step_id, condition, next_step_id, priority)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [step_id, condition, next_step_id || null, priority || 99]
    );
    return result.rows[0];
  },

  /**
   * Get all rules for a step, ordered by priority
   */
  async findByStep(step_id) {
    const result = await pool.query(
      `SELECT r.*, s.name AS next_step_name
       FROM rules r
       LEFT JOIN steps s ON r.next_step_id = s.id
       WHERE r.step_id = $1
       ORDER BY r.priority ASC`,
      [step_id]
    );
    return result.rows;
  },

  /**
   * Find rule by ID
   */
  async findById(id) {
    const result = await pool.query('SELECT * FROM rules WHERE id = $1', [id]);
    return result.rows[0] || null;
  },

  /**
   * Update rule
   */
  async update(id, { condition, next_step_id, priority }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (condition !== undefined)    { fields.push(`condition = $${idx++}`);    values.push(condition); }
    if (next_step_id !== undefined) { fields.push(`next_step_id = $${idx++}`); values.push(next_step_id || null); }
    if (priority !== undefined)     { fields.push(`priority = $${idx++}`);     values.push(priority); }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE rules SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  },

  /**
   * Delete rule by ID
   */
  async delete(id) {
    await pool.query('DELETE FROM rules WHERE id = $1', [id]);
  },

  /**
   * Get the next available priority for a step's rules
   */
  async getNextPriority(step_id) {
    const result = await pool.query(
      'SELECT COALESCE(MAX(priority), 0) + 1 AS next_priority FROM rules WHERE step_id = $1',
      [step_id]
    );
    return parseInt(result.rows[0].next_priority, 10);
  },
};

module.exports = RuleModel;
