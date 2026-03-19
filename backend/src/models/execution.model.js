const pool = require('../config/db');

const ExecutionModel = {
  /**
   * Create a new execution record
   */
  async create({ workflow_id, workflow_version, data, triggered_by }) {
    const result = await pool.query(
      `INSERT INTO executions
         (workflow_id, workflow_version, status, data, triggered_by, started_at)
       VALUES ($1, $2, 'in_progress', $3, $4, NOW())
       RETURNING *`,
      [workflow_id, workflow_version, JSON.stringify(data || {}), triggered_by || 'system']
    );
    return result.rows[0];
  },

  /**
   * Find execution by ID
   */
  async findById(id) {
    const result = await pool.query('SELECT * FROM executions WHERE id = $1', [id]);
    return result.rows[0] || null;
  },

  /**
   * List executions with filters, pagination, and workflow name join
   */
  async findAll({ workflow_id, status, page = 1, limit = 10, date_from, date_to }) {
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];
    let paramIndex = 1;

    if (workflow_id) {
      conditions.push(`e.workflow_id = $${paramIndex++}`);
      params.push(workflow_id);
    }
    if (status) {
      conditions.push(`e.status = $${paramIndex++}`);
      params.push(status);
    }
    if (date_from) {
      conditions.push(`e.created_at >= $${paramIndex++}`);
      params.push(date_from);
    }
    if (date_to) {
      conditions.push(`e.created_at <= $${paramIndex++}`);
      params.push(date_to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM executions e ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const dataParams = [...params, limit, offset];
    const result = await pool.query(
      `SELECT e.*, w.name AS workflow_name
       FROM executions e
       JOIN workflows w ON e.workflow_id = w.id
       ${whereClause}
       ORDER BY e.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      dataParams
    );

    return { executions: result.rows, total };
  },

  /**
   * Cancel an execution
   */
  async cancel(id) {
    const result = await pool.query(
      `UPDATE executions
       SET status='canceled', ended_at=NOW(), updated_at=NOW()
       WHERE id=$1
       RETURNING *`,
      [id]
    );
    return result.rows[0];
  },

  /**
   * Retry a failed execution
   */
  async retry(id) {
    const result = await pool.query(
      `UPDATE executions
       SET status='in_progress', ended_at=NULL, retries=retries+1, updated_at=NOW()
       WHERE id=$1
       RETURNING *`,
      [id]
    );
    return result.rows[0];
  },
};

module.exports = ExecutionModel;
