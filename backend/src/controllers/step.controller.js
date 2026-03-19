const { body } = require('express-validator');
const validate = require('../middleware/validate');
const StepModel    = require('../models/step.model');
const WorkflowModel = require('../models/workflow.model');
const pool = require('../config/db');

const stepValidation = [
  body('name').trim().notEmpty().withMessage('Step name is required'),
  body('step_type').isIn(['task', 'approval', 'notification'])
    .withMessage('step_type must be one of: task, approval, notification'),
  validate,
];

const updateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('step_type').optional().isIn(['task', 'approval', 'notification'])
    .withMessage('step_type must be one of: task, approval, notification'),
  validate,
];

// POST /api/workflows/:workflow_id/steps
const createStep = [
  ...stepValidation,
  async (req, res) => {
    const { workflow_id } = req.params;
    const { name, step_type, step_order, metadata } = req.body;

    // Verify workflow exists
    const workflow = await WorkflowModel.findById(workflow_id);
    if (!workflow) {
      const err = new Error('Workflow not found');
      err.status = 404;
      throw err;
    }

    // Auto-calculate step_order if not provided
    const orderResult = await pool.query(
      'SELECT COALESCE(MAX(step_order), 0) + 1 AS next_order FROM steps WHERE workflow_id = $1',
      [workflow_id]
    );
    const nextOrder = step_order !== undefined ? step_order : parseInt(orderResult.rows[0].next_order, 10);

    const step = await StepModel.create({ workflow_id, name, step_type, step_order: nextOrder, metadata });

    // Auto-set start_step_id if workflow has none
    if (!workflow.start_step_id) {
      await WorkflowModel.update(workflow_id, { start_step_id: step.id });
    }

    res.status(201).json({ success: true, data: step });
  },
];

// GET /api/workflows/:workflow_id/steps
const getSteps = async (req, res) => {
  const { workflow_id } = req.params;

  const workflow = await WorkflowModel.findById(workflow_id);
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.status = 404;
    throw err;
  }

  const steps = await StepModel.findByWorkflow(workflow_id);
  res.json({ success: true, data: steps });
};

// PUT /api/steps/:id
const updateStep = [
  ...updateValidation,
  async (req, res) => {
    const { name, step_type, step_order, metadata } = req.body;

    const existing = await StepModel.findById(req.params.id);
    if (!existing) {
      const err = new Error('Step not found');
      err.status = 404;
      throw err;
    }

    const updated = await StepModel.update(req.params.id, { name, step_type, step_order, metadata });
    res.json({ success: true, data: updated });
  },
];

// DELETE /api/steps/:id
const deleteStep = async (req, res) => {
  const step = await StepModel.findById(req.params.id);
  if (!step) {
    const err = new Error('Step not found');
    err.status = 404;
    throw err;
  }

  // Check if this is the workflow's start step
  const wfResult = await pool.query(
    'SELECT * FROM workflows WHERE id = $1',
    [step.workflow_id]
  );
  const workflow = wfResult.rows[0];

  if (workflow && workflow.start_step_id === step.id) {
    // Find next available step
    const nextStep = await StepModel.findNextStartStep(step.workflow_id, step.id);
    await WorkflowModel.update(step.workflow_id, {
      start_step_id: nextStep ? nextStep.id : null,
    });
  }

  await StepModel.delete(req.params.id);
  res.json({ success: true, message: 'Step deleted successfully' });
};

module.exports = { createStep, getSteps, updateStep, deleteStep };
