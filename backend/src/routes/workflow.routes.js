const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/workflow.controller');

router.get('/',       ctrl.getWorkflows);
router.post('/',      ctrl.createWorkflow);
router.get('/:id',    ctrl.getWorkflow);
router.put('/:id',    ctrl.updateWorkflow);
router.delete('/:id', ctrl.deleteWorkflow);

module.exports = router;
