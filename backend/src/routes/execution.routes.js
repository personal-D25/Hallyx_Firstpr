const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/execution.controller');

// GET /api/executions — audit list
router.get('/', ctrl.getExecutions);

// GET /api/executions/:id — single execution
router.get('/:id', ctrl.getExecution);

// POST /api/executions/:id/cancel
router.post('/:id/cancel', ctrl.cancelExecution);

// POST /api/executions/:id/retry
router.post('/:id/retry', ctrl.retryExecution);

module.exports = router;
