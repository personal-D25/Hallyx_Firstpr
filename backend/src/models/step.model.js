const pool = require('../config/db');

const StepModel = {
  /**
   * Create a new step for a workflow
   */
  async create({ workflow_id, name, step_type, step_order, metadata }) {
    const result = await pool.query(
      `INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [workflow_id, name, step_type, step_order || 0, JSON.stringify(metadata || {})]
    );
    return result.rows[0];
  },

  /**
   * Get all steps for a workflow with their rules
   */
  async findByWorkflow(workflow_id) {
    const stepsResult = await pool.query(
      'SELECT * FROM steps WHERE workflow_id = $1 ORDER BY step_order ASC',
      [workflow_id]
    );

    const steps = await Promise.all(
      stepsResult.rows.map(async (step) => {
        const rulesResult = await pool.query(
          `SELECT r.*, s.name AS next_step_name
           FROM rules r
           LEFT JOIN steps s ON r.next_step_id = s.id
           WHERE r.step_id = $1
           ORDER BY r.priority ASC`,
          [step.id]
        );
        return { ...step, rules: rulesResult.rows };
      })
    );

    return steps;
  },

  /**
   * Find step by ID
   */
  async findById(id) {
    const result = await pool.query('SELECT * FROM steps WHERE id = $1', [id]);
    return result.rows[0] || null;
  },

  /**
   * Update step
   */
  async update(id, { name, step_type, step_order, metadata }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined)       { fields.push(`name = $${idx++}`);       values.push(name); }
    if (step_type !== undefined)  { fields.push(`step_type = $${idx++}`);  values.push(step_type); }
    if (step_order !== undefined) { fields.push(`step_order = $${idx++}`); values.push(step_order); }
    if (metadata !== undefined)   { fields.push(`metadata = $${idx++}`);   values.push(JSON.stringify(metadata)); }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE steps SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  },

  /**
   * Delete step by ID
   */
  async delete(id) {
    await pool.query('DELETE FROM steps WHERE id = $1', [id]);
  },

  /**
   * Get the step with the lowest step_order for a workflow (excluding a specific step ID)
   */
  async findNextStartStep(workflow_id, excludeStepId) {
    const result = await pool.query(
      `SELECT * FROM steps WHERE workflow_id = $1 AND id != $2 ORDER BY step_order ASC LIMIT 1`,
      [workflow_id, excludeStepId]
    );
    return result.rows[0] || null;
  },
};

module.exports = StepModel;
