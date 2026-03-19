const { body } = require('express-validator');
const validate   = require('../middleware/validate');
const WorkflowModel = require('../models/workflow.model');

// Validation rules
const createValidation = [
  body('name').trim().notEmpty().withMessage('Workflow name is required'),
  body('input_schema').optional().isObject().withMessage('input_schema must be a JSON object'),
  validate,
];

const updateValidation = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('input_schema').optional().isObject().withMessage('input_schema must be a JSON object'),
  body('is_active').optional().isBoolean().withMessage('is_active must be a boolean'),
  validate,
];

// POST /api/workflows
const createWorkflow = [
  ...createValidation,
  async (req, res) => {
    const { name, description, input_schema, steps } = req.body;

    let workflow;
    if (steps && Array.isArray(steps) && steps.length > 0) {
      workflow = await WorkflowModel.createWithSteps({ name, description, input_schema, steps });
    } else {
      workflow = await WorkflowModel.create({ name, description, input_schema });
    }

    res.status(201).json({ success: true, data: workflow });
  },
];

// GET /api/workflows
const getWorkflows = async (req, res) => {
  const { search, page = 1, limit = 10, is_active } = req.query;
  const pageNum  = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));

  const { workflows, total } = await WorkflowModel.findAll({
    search,
    page:      pageNum,
    limit:     limitNum,
    is_active,
  });

  res.json({
    success: true,
    data: {
      workflows,
      total,
      page:        pageNum,
      totalPages:  Math.ceil(total / limitNum),
    },
  });
};

// GET /api/workflows/:id
const getWorkflow = async (req, res) => {
  const workflow = await WorkflowModel.findById(req.params.id);
  if (!workflow) {
    const err = new Error('Workflow not found');
    err.status = 404;
    throw err;
  }
  res.json({ success: true, data: workflow });
};

// PUT /api/workflows/:id
const updateWorkflow = [
  ...updateValidation,
  async (req, res) => {
    const { name, description, input_schema, is_active, start_step_id } = req.body;

    const existing = await WorkflowModel.findById(req.params.id);
    if (!existing) {
      const err = new Error('Workflow not found');
      err.status = 404;
      throw err;
    }

    const updated = await WorkflowModel.update(req.params.id, {
      name,
      description,
      input_schema,
      is_active,
      start_step_id,
    });
    res.json({ success: true, data: updated });
  },
];

// DELETE /api/workflows/:id
const deleteWorkflow = async (req, res) => {
  const existing = await WorkflowModel.findById(req.params.id);
  if (!existing) {
    const err = new Error('Workflow not found');
    err.status = 404;
    throw err;
  }
  await WorkflowModel.delete(req.params.id);
  res.json({ success: true, message: 'Workflow deleted successfully' });
};

module.exports = {
  createWorkflow,
  getWorkflows,
  getWorkflow,
  updateWorkflow,
  deleteWorkflow,
};
