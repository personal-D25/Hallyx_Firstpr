const { body } = require('express-validator');
const validate       = require('../middleware/validate');
const ExecutionModel = require('../models/execution.model');
const WorkflowModel  = require('../models/workflow.model');
const ruleEngine     = require('../engine/ruleEngine');

/**
 * Validates input data against the workflow's input_schema.
 * Returns array of error messages (empty if valid).
 */
function validateInputData(data, schema) {
  const errors = [];
  for (const [fieldName, fieldDef] of Object.entries(schema)) {
    const value = data[fieldName];
    const isEmpty = value === undefined || value === null || value === '';

    if (fieldDef.required && isEmpty) {
      errors.push(`Field "${fieldName}" is required`);
      continue;
    }
    if (isEmpty) continue;

    if (fieldDef.type === 'number' && isNaN(Number(value))) {
      errors.push(`Field "${fieldName}" must be a number`);
    }
    if (fieldDef.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(`Field "${fieldName}" must be a boolean`);
    }
    if (fieldDef.allowed_values && !fieldDef.allowed_values.includes(value)) {
      errors.push(`Field "${fieldName}" must be one of: ${fieldDef.allowed_values.join(', ')}`);
    }
  }
  return errors;
}

// POST /api/workflows/:workflow_id/execute
const executeWorkflow = [
  body('data').isObject().withMessage('data must be a JSON object'),
  validate,
  async (req, res) => {
    const { workflow_id } = req.params;
    const { data = {}, triggered_by = 'user' } = req.body;

    const workflow = await WorkflowModel.findById(workflow_id);
    if (!workflow) {
      const err = new Error('Workflow not found');
      err.status = 404;
      throw err;
    }
    if (!workflow.is_active) {
      return res.status(400).json({ success: false, message: 'Workflow is not active' });
    }
    if (!workflow.start_step_id) {
      return res.status(400).json({ success: false, message: 'Workflow has no start step configured' });
    }

    // Validate input against schema
    const schemaErrors = validateInputData(data, workflow.input_schema || {});
    if (schemaErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Input validation failed',
        errors: schemaErrors.map(e => ({ message: e })),
      });
    }

    // Coerce numeric fields
    const coercedData = { ...data };
    if (workflow.input_schema) {
      for (const [field, def] of Object.entries(workflow.input_schema)) {
        if (def.type === 'number' && coercedData[field] !== undefined && coercedData[field] !== '') {
          coercedData[field] = Number(coercedData[field]);
        }
      }
    }

    const execution = await ExecutionModel.create({
      workflow_id,
      workflow_version: workflow.version,
      data:             coercedData,
      triggered_by,
    });

    // Fire-and-forget — never await
    ruleEngine.run(execution.id, workflow_id).catch((err) => {
      console.error(`[Execution] Background run error for ${execution.id}:`, err);
    });

    res.status(201).json({ success: true, data: { executionId: execution.id } });
  },
];

// GET /api/executions/:id
const getExecution = async (req, res) => {
  const execution = await ExecutionModel.findById(req.params.id);
  if (!execution) {
    const err = new Error('Execution not found');
    err.status = 404;
    throw err;
  }
  res.json({ success: true, data: execution });
};

// GET /api/executions
const getExecutions = async (req, res) => {
  const { workflow_id, status, page = 1, limit = 10, date_from, date_to } = req.query;
  const pageNum  = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

  const { executions, total } = await ExecutionModel.findAll({
    workflow_id,
    status,
    page:      pageNum,
    limit:     limitNum,
    date_from,
    date_to,
  });

  res.json({
    success: true,
    data: {
      executions,
      total,
      page:       pageNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

// POST /api/executions/:id/cancel
const cancelExecution = async (req, res) => {
  const execution = await ExecutionModel.findById(req.params.id);
  if (!execution) {
    const err = new Error('Execution not found');
    err.status = 404;
    throw err;
  }
  if (!['pending', 'in_progress'].includes(execution.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel execution with status "${execution.status}"`,
    });
  }
  const updated = await ExecutionModel.cancel(req.params.id);
  res.json({ success: true, data: updated });
};

// POST /api/executions/:id/retry
const retryExecution = async (req, res) => {
  const execution = await ExecutionModel.findById(req.params.id);
  if (!execution) {
    const err = new Error('Execution not found');
    err.status = 404;
    throw err;
  }
  if (execution.status !== 'failed') {
    return res.status(400).json({
      success: false,
      message: `Can only retry failed executions. Current status: "${execution.status}"`,
    });
  }

  const updated = await ExecutionModel.retry(req.params.id);

  // Re-run from current_step_id (or start again if null)
  const startFromStep = execution.current_step_id;
  ruleEngine.run(updated.id, execution.workflow_id, startFromStep).catch((err) => {
    console.error(`[Execution] Retry run error for ${updated.id}:`, err);
  });

  res.json({ success: true, data: { executionId: updated.id } });
};

module.exports = {
  executeWorkflow,
  getExecution,
  getExecutions,
  cancelExecution,
  retryExecution,
};
