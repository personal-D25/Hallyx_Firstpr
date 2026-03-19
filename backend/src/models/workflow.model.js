const pool = require('../config/db');

const WorkflowModel = {
  /**
   * Create a new workflow
   */
  async create({ name, description, input_schema }) {
    const result = await pool.query(
      `INSERT INTO workflows (name, description, input_schema)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, description || null, JSON.stringify(input_schema || {})]
    );
    return result.rows[0];
  },

  /**
   * Create a full workflow with steps and rules in a transaction
   */
  async createWithSteps({ name, description, input_schema, steps = [] }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Create Workflow
      const wfResult = await client.query(
        `INSERT INTO workflows (name, description, input_schema)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [name, description || null, JSON.stringify(input_schema || {})]
      );
      const workflow = wfResult.rows[0];

      // 2. Create Steps and their Rules
      const createdSteps = [];
      let startStepId = null;

      // Use a map to track frontend temp IDs to backend real IDs for rule next_step_id
      const idMap = {};

      // First pass: Create all steps
      for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        const stepResult = await client.query(
          `INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [workflow.id, s.name, s.step_type, s.step_order || (i + 1), JSON.stringify(s.metadata || {})]
        );
        const newStep = stepResult.rows[0];
        createdSteps.push(newStep);
        if (i === 0) startStepId = newStep.id;

        // If the frontend provided a temp ID, map it
        if (s.id) idMap[s.id] = newStep.id;
      }

      // Second pass: Create rules for each step
      for (let i = 0; i < steps.length; i++) {
        const s = steps[i];
        const realStepId = createdSteps[i].id;
        const rules = s.rules || [];

        for (const r of rules) {
          // Resolve next_step_id if it's a temp ID from the frontend
          const nextStepId = r.next_step_id && idMap[r.next_step_id] ? idMap[r.next_step_id] : (r.next_step_id || null);

          await client.query(
            `INSERT INTO rules (step_id, condition, next_step_id, priority)
             VALUES ($1, $2, $3, $4)`,
            [realStepId, r.condition, nextStepId, r.priority || 99]
          );
        }
      }

      // 3. Set start_step_id
      if (startStepId) {
        await client.query(
          'UPDATE workflows SET start_step_id = $1 WHERE id = $2',
          [startStepId, workflow.id]
        );
        workflow.start_step_id = startStepId;
      }

      await client.query('COMMIT');
      return { ...workflow, steps: createdSteps };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  /**
   * Get paginated workflows with step count
   */
  async findAll({ search, page = 1, limit = 10, is_active }) {
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];
    let paramIndex = 1;

    if (search) {
      conditions.push(`w.name ILIKE $${paramIndex++}`);
      params.push(`%${search}%`);
    }
    if (is_active !== undefined && is_active !== null && is_active !== '') {
      conditions.push(`w.is_active = $${paramIndex++}`);
      params.push(is_active === 'true' || is_active === true);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM workflows w ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const dataParams = [...params, limit, offset];
    const result = await pool.query(
      `SELECT w.*,
              COALESCE((SELECT COUNT(*) FROM steps s WHERE s.workflow_id = w.id), 0) AS step_count
       FROM workflows w
       ${whereClause}
       ORDER BY w.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      dataParams
    );

    return { workflows: result.rows, total };
  },

  /**
   * Get workflow by ID with steps and rules
   */
  async findById(id) {
    const wfResult = await pool.query('SELECT * FROM workflows WHERE id = $1', [id]);
    if (wfResult.rows.length === 0) return null;

    const workflow = wfResult.rows[0];

    const stepsResult = await pool.query(
      'SELECT * FROM steps WHERE workflow_id = $1 ORDER BY step_order ASC',
      [id]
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

    return { ...workflow, steps };
  },

  /**
   * Update workflow
   */
  async update(id, { name, description, input_schema, is_active, start_step_id }) {
    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined)         { fields.push(`name = $${idx++}`);         values.push(name); }
    if (description !== undefined)  { fields.push(`description = $${idx++}`);  values.push(description); }
    if (input_schema !== undefined) { fields.push(`input_schema = $${idx++}`); values.push(JSON.stringify(input_schema)); }
    if (is_active !== undefined)    { fields.push(`is_active = $${idx++}`);    values.push(is_active); }
    if (start_step_id !== undefined){ fields.push(`start_step_id = $${idx++}`); values.push(start_step_id); }

    fields.push(`version = version + 1`);
    fields.push(`updated_at = NOW()`);

    values.push(id);
    const result = await pool.query(
      `UPDATE workflows SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0];
  },

  /**
   * Delete workflow by ID
   */
  async delete(id) {
    await pool.query('DELETE FROM workflows WHERE id = $1', [id]);
  },
};

module.exports = WorkflowModel;
