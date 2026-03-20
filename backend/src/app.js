require('dotenv').config();
require('express-async-errors');

const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const morgan       = require('morgan');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const workflowRoutes                           = require('./routes/workflow.routes');
const { workflowStepRouter, stepRouter }       = require('./routes/step.routes');
const { stepRuleRouter, ruleRouter }           = require('./routes/rule.routes');
const executionRoutes                          = require('./routes/execution.routes');
const executionController                      = require('./controllers/execution.controller');

// Initialize DB (will log connected or exit on failure)
require('./config/db');

const app = express();

// Security & logging
app.use(helmet());
const allowedOrigins = [
  "http://localhost:5173",
  "https://my-project-blond-delta.vercel.app"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS not allowed"));
    }
  },
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'WorkflowOS API is running', timestamp: new Date().toISOString() });
});

// === Routes ===

// Workflows
app.use('/api/workflows', workflowRoutes);

// Steps nested under workflow: GET/POST /api/workflows/:workflow_id/steps
app.use('/api/workflows/:workflow_id/steps', workflowStepRouter);

// Steps standalone: PUT/DELETE /api/steps/:id
app.use('/api/steps', stepRouter);

// Rules nested under step: GET/POST /api/steps/:step_id/rules
app.use('/api/steps/:step_id/rules', stepRuleRouter);

// Rules standalone: PUT/DELETE /api/rules/:id
app.use('/api/rules', ruleRouter);

// Execute: POST /api/workflows/:workflow_id/execute
app.post('/api/workflows/:workflow_id/execute', executionController.executeWorkflow);

// Executions: GET list, GET/:id, POST cancel/retry
app.use('/api/executions', executionRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 WorkflowOS API running on port ${PORT}`);
  console.log(`   Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log(`   Health:   http://localhost:${PORT}/health`);
});

module.exports = app;
