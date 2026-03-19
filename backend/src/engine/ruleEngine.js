const pool = require('../config/db');

/**
 * Validates a condition string to ensure it can be parsed.
 * Returns { valid: true } or { valid: false, error: string }
 */
function validateCondition(condition) {
  if (condition === 'DEFAULT') {
    return { valid: true };
  }
  try {
    // Replace helper functions before validation
    const transformed = transformCondition(condition);
    // Try to compile the expression
    // eslint-disable-next-line no-new-func
    new Function('return (' + transformed + ')');
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Transforms condition string:
 * - contains(field, "val")    → field.includes("val")
 * - startsWith(field, "val")  → field.startsWith("val")
 * - endsWith(field, "val")    → field.endsWith("val")
 */
function transformCondition(condition) {
  return condition
    .replace(/contains\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.includes($2)')
    .replace(/startsWith\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.startsWith($2)')
    .replace(/endsWith\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.endsWith($2)');
}

/**
 * Evaluates a condition against provided data object.
 * Returns true if condition matches, false otherwise (never throws).
 */
function evaluateCondition(condition, data) {
  if (condition === 'DEFAULT') {
    return true;
  }
  try {
    const transformed = transformCondition(condition);
    const keys   = Object.keys(data);
    const values = Object.values(data);
    // eslint-disable-next-line no-new-func
    const fn = new Function(...keys, `return (${transformed})`);
    return Boolean(fn(...values));
  } catch (err) {
    console.error(`[RuleEngine] evaluateCondition error for condition "${condition}":`, err.message);
    return false;
  }
}

/**
 * Main execution runner. Runs the rule engine for a given execution.
 * Called asynchronously — never awaited by the HTTP handler.
 */
async function run(executionId, workflowId) {
  const MAX_ITERATIONS = parseInt(process.env.MAX_LOOP_ITERATIONS || '50', 10);
  let iterationCount   = 0;
  const stepVisitCounts = {};

  try {
    // Load execution
    const execResult = await pool.query(
      'SELECT * FROM executions WHERE id = $1',
      [executionId]
    );
    if (execResult.rows.length === 0) {
      console.error(`[RuleEngine] Execution ${executionId} not found`);
      return;
    }
    let execution = execResult.rows[0];

    // Load workflow with start step
    const wfResult = await pool.query(
      'SELECT * FROM workflows WHERE id = $1',
      [workflowId]
    );
    if (wfResult.rows.length === 0) {
      await markFailed(executionId, execution.logs, 'Workflow not found');
      return;
    }
    const workflow = wfResult.rows[0];

    if (!workflow.start_step_id) {
      await markFailed(executionId, execution.logs, 'Workflow has no start step defined');
      return;
    }

    let currentStepId = workflow.start_step_id;
    let logs = Array.isArray(execution.logs) ? [...execution.logs] : [];

    // Main engine loop
    while (currentStepId) {
      iterationCount++;

      if (iterationCount > MAX_ITERATIONS) {
        await markFailed(executionId, logs, 'Max iterations exceeded — possible infinite loop detected');
        return;
      }

      // Load step
      const stepResult = await pool.query(
        'SELECT * FROM steps WHERE id = $1',
        [currentStepId]
      );
      if (stepResult.rows.length === 0) {
        await markFailed(executionId, logs, `Step ${currentStepId} not found`);
        return;
      }
      const step = stepResult.rows[0];

      // Detect infinite loops on same step
      stepVisitCounts[step.id] = (stepVisitCounts[step.id] || 0) + 1;
      if (stepVisitCounts[step.id] > 10) {
        await markFailed(
          executionId,
          logs,
          `Infinite loop detected on step: ${step.name}`
        );
        return;
      }

      // Load rules ordered by priority
      const rulesResult = await pool.query(
        'SELECT r.*, s.name AS next_step_name FROM rules r LEFT JOIN steps s ON r.next_step_id = s.id WHERE r.step_id = $1 ORDER BY r.priority ASC',
        [step.id]
      );
      const rules = rulesResult.rows;

      const stepStartedAt = new Date();
      const evaluatedRules = [];
      let selectedRule = null;

      // Re-load execution data in case it changed (for retry scenarios)
      const freshExec = await pool.query('SELECT data FROM executions WHERE id = $1', [executionId]);
      const currentData = freshExec.rows[0]?.data || {};

      for (const rule of rules) {
        const result = evaluateCondition(rule.condition, currentData);
        evaluatedRules.push({
          rule_id:   rule.id,
          condition: rule.condition,
          result,
          priority:  rule.priority,
        });
        if (result === true) {
          selectedRule = rule;
          break;
        }
      }

      const stepEndedAt = new Date();

      if (!selectedRule) {
        const logEntry = {
          step_id:        step.id,
          step_name:      step.name,
          step_type:      step.step_type,
          evaluated_rules: evaluatedRules,
          selected_next_step: null,
          next_step_id:   null,
          status:         'failed',
          error_message:  'No matching rule found for this step',
          started_at:     stepStartedAt.toISOString(),
          ended_at:       stepEndedAt.toISOString(),
          duration_ms:    stepEndedAt - stepStartedAt,
        };
        logs.push(logEntry);
        await pool.query(
          'UPDATE executions SET status=$1, logs=$2, ended_at=$3, updated_at=NOW() WHERE id=$4',
          ['failed', JSON.stringify(logs), stepEndedAt.toISOString(), executionId]
        );
        return;
      }

      const logEntry = {
        step_id:        step.id,
        step_name:      step.name,
        step_type:      step.step_type,
        evaluated_rules: evaluatedRules,
        selected_next_step: selectedRule.next_step_id
          ? (selectedRule.next_step_name || selectedRule.next_step_id)
          : 'End of Workflow',
        next_step_id:   selectedRule.next_step_id,
        status:         'completed',
        started_at:     stepStartedAt.toISOString(),
        ended_at:       stepEndedAt.toISOString(),
        duration_ms:    stepEndedAt - stepStartedAt,
      };
      logs.push(logEntry);

      // Persist log + current step
      await pool.query(
        'UPDATE executions SET logs=$1, current_step_id=$2, updated_at=NOW() WHERE id=$3',
        [JSON.stringify(logs), step.id, executionId]
      );

      // Check if workflow ends
      if (!selectedRule.next_step_id) {
        await pool.query(
          'UPDATE executions SET status=$1, ended_at=$2, updated_at=NOW() WHERE id=$3',
          ['completed', stepEndedAt.toISOString(), executionId]
        );
        return;
      }

      currentStepId = selectedRule.next_step_id;
    }
  } catch (err) {
    console.error(`[RuleEngine] Unexpected error for execution ${executionId}:`, err);
    try {
      const execResult = await pool.query('SELECT logs FROM executions WHERE id=$1', [executionId]);
      const existingLogs = execResult.rows[0]?.logs || [];
      const errorLog = {
        status:        'failed',
        error_message: err.message,
        ended_at:      new Date().toISOString(),
      };
      const updatedLogs = [...existingLogs, errorLog];
      await pool.query(
        'UPDATE executions SET status=$1, logs=$2, ended_at=$3, updated_at=NOW() WHERE id=$4',
        ['failed', JSON.stringify(updatedLogs), new Date().toISOString(), executionId]
      );
    } catch (updateErr) {
      console.error(`[RuleEngine] Failed to mark execution as failed:`, updateErr);
    }
  }
}

/**
 * Helper: mark an execution as failed with a reason appended to logs.
 */
async function markFailed(executionId, logs, reason) {
  const errorEntry = {
    status:        'failed',
    error_message: reason,
    ended_at:      new Date().toISOString(),
  };
  const updatedLogs = [...(logs || []), errorEntry];
  await pool.query(
    'UPDATE executions SET status=$1, logs=$2, ended_at=$3, updated_at=NOW() WHERE id=$4',
    ['failed', JSON.stringify(updatedLogs), new Date().toISOString(), executionId]
  );
}

module.exports = { validateCondition, evaluateCondition, run };
