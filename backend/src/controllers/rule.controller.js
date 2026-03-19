const { body } = require('express-validator');
const validate  = require('../middleware/validate');
const RuleModel = require('../models/rule.model');
const StepModel = require('../models/step.model');
const ruleEngine = require('../engine/ruleEngine');

const createValidation = [
  body('condition').trim().notEmpty().withMessage('Condition is required'),
  body('priority').optional().isInt({ min: 1 }).withMessage('Priority must be a positive integer'),
  validate,
];

const updateValidation = [
  body('condition').optional().trim().notEmpty().withMessage('Condition cannot be empty'),
  body('priority').optional().isInt({ min: 1 }).withMessage('Priority must be a positive integer'),
  validate,
];

// POST /api/steps/:step_id/rules
const createRule = [
  ...createValidation,
  async (req, res) => {
    const { step_id } = req.params;
    const { condition, next_step_id, priority } = req.body;

    // Verify step exists
    const step = await StepModel.findById(step_id);
    if (!step) {
      const err = new Error('Step not found');
      err.status = 404;
      throw err;
    }

    // Validate condition syntax
    const validation = ruleEngine.validateCondition(condition);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: `Invalid condition syntax: ${validation.error}`,
      });
    }

    // Auto-assign priority if not provided
    const nextPriority = priority !== undefined
      ? priority
      : await RuleModel.getNextPriority(step_id);

    const rule = await RuleModel.create({
      step_id,
      condition,
      next_step_id: next_step_id || null,
      priority: nextPriority,
    });

    res.status(201).json({ success: true, data: rule });
  },
];

// GET /api/steps/:step_id/rules
const getRules = async (req, res) => {
  const { step_id } = req.params;

  const step = await StepModel.findById(step_id);
  if (!step) {
    const err = new Error('Step not found');
    err.status = 404;
    throw err;
  }

  const rules = await RuleModel.findByStep(step_id);
  res.json({ success: true, data: rules });
};

// PUT /api/rules/:id
const updateRule = [
  ...updateValidation,
  async (req, res) => {
    const { condition, next_step_id, priority } = req.body;

    const existing = await RuleModel.findById(req.params.id);
    if (!existing) {
      const err = new Error('Rule not found');
      err.status = 404;
      throw err;
    }

    // Validate condition syntax if provided
    if (condition !== undefined) {
      const validation = ruleEngine.validateCondition(condition);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: `Invalid condition syntax: ${validation.error}`,
        });
      }
    }

    const updated = await RuleModel.update(req.params.id, { condition, next_step_id, priority });
    res.json({ success: true, data: updated });
  },
];

// DELETE /api/rules/:id
const deleteRule = async (req, res) => {
  const existing = await RuleModel.findById(req.params.id);
  if (!existing) {
    const err = new Error('Rule not found');
    err.status = 404;
    throw err;
  }
  await RuleModel.delete(req.params.id);
  res.json({ success: true, message: 'Rule deleted successfully' });
};

module.exports = { createRule, getRules, updateRule, deleteRule };
