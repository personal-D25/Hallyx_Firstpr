const express  = require('express');
const router   = express.Router({ mergeParams: true });
const ctrl     = require('../controllers/rule.controller');

// Mounted at /api/steps/:step_id/rules
router.get('/',    ctrl.getRules);
router.post('/',   ctrl.createRule);

// Separate router for /api/rules/:id
const ruleRouter = express.Router();
ruleRouter.put('/:id',    ctrl.updateRule);
ruleRouter.delete('/:id', ctrl.deleteRule);

module.exports = { stepRuleRouter: router, ruleRouter };
