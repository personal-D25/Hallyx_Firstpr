const express  = require('express');
const router   = express.Router({ mergeParams: true });
const ctrl     = require('../controllers/step.controller');

// Mounted at /api/workflows/:workflow_id/steps
router.get('/',    ctrl.getSteps);
router.post('/',   ctrl.createStep);

// Separate router for /api/steps/:id (no workflow_id param)
const stepRouter = express.Router();
stepRouter.put('/:id',    ctrl.updateStep);
stepRouter.delete('/:id', ctrl.deleteStep);

module.exports = { workflowStepRouter: router, stepRouter };
