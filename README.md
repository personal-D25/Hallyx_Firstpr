# ⬡ WorkflowOS — Intelligent Workflow Automation System

A production-ready, full-stack workflow automation platform featuring a rule-based execution engine, real-time execution tracking, and a Lusion-level glassmorphism UI.

---

## ✨ Features

- **Visual Workflow Builder** — Create and edit workflows with drag-and-drop step ordering
- **Rule Engine** — Condition-based routing (`amount > 100 && country == 'US'`)
- **Live Execution Tracking** — Real-time step-by-step animation with polling
- **Audit Log** — Full execution history with expandable log trees
- **Glassmorphism UI** — Particle canvas, GSAP animations, framer-motion transitions
- **PostgreSQL Backend** — Versioned workflows, execution retries, cascade deletes

---

## 🛠 Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm 9+

---

## 🚀 Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/your-org/workflow-automation.git
cd workflow-automation
```

### 2. Set up the backend

```bash
cd backend
npm install
```

### 3. Configure backend environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your PostgreSQL credentials:

```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=workflow_db
DB_USER=postgres
DB_PASSWORD=yourpassword
FRONTEND_URL=http://localhost:5173
MAX_LOOP_ITERATIONS=50
```

### 4. Create the database

```bash
createdb workflow_db
```

### 5. Run the schema migration

```bash
psql -d workflow_db -f src/migrations/init.sql
```

### 6. Seed demo data

```bash
psql -d workflow_db -f src/migrations/seed.sql
```

### 7. Start the backend server

```bash
npm run dev
```

> API runs on **http://localhost:5000**

---

### 8. Set up the frontend

```bash
cd ../frontend
npm install
```

### 9. Configure frontend environment

```bash
cp .env.example .env
```

The default `.env` is:
```
VITE_API_URL=http://localhost:5000/api
```

### 10. Start the frontend dev server

```bash
npm run dev
```

> UI runs on **http://localhost:5173**

---

## 📡 API Reference

| Method | Endpoint | Description | Body |
|--------|----------|-------------|------|
| `GET` | `/api/workflows` | List workflows (paginated, filterable) | — |
| `POST` | `/api/workflows` | Create workflow | `{ name, description, input_schema }` |
| `GET` | `/api/workflows/:id` | Get workflow with steps+rules | — |
| `PUT` | `/api/workflows/:id` | Update workflow | `{ name, description, is_active, ... }` |
| `DELETE` | `/api/workflows/:id` | Delete workflow (cascade) | — |
| `GET` | `/api/workflows/:id/steps` | List steps with rules | — |
| `POST` | `/api/workflows/:id/steps` | Create step | `{ name, step_type, step_order, metadata }` |
| `PUT` | `/api/steps/:id` | Update step | `{ name, step_type, step_order, metadata }` |
| `DELETE` | `/api/steps/:id` | Delete step | — |
| `GET` | `/api/steps/:id/rules` | List rules for step | — |
| `POST` | `/api/steps/:id/rules` | Create rule | `{ condition, next_step_id, priority }` |
| `PUT` | `/api/rules/:id` | Update rule | `{ condition, next_step_id, priority }` |
| `DELETE` | `/api/rules/:id` | Delete rule | — |
| `POST` | `/api/workflows/:id/execute` | Execute workflow | `{ data: {}, triggered_by }` |
| `GET` | `/api/executions` | List all executions (paginated) | — |
| `GET` | `/api/executions/:id` | Get execution + logs | — |
| `POST` | `/api/executions/:id/cancel` | Cancel execution | — |
| `POST` | `/api/executions/:id/retry` | Retry failed execution | — |

> All responses follow `{ success: true, data: {} }` or `{ success: false, message: "" }`.

---

## 📐 Rule Condition Syntax

Rules are evaluated as JavaScript expressions against the workflow input data.

| Pattern | Example |
|---------|---------|
| Comparison | `amount > 100` |
| Equality | `country == 'US'` |
| Inequality | `priority != 'Low'` |
| Logical AND | `amount > 100 && country == 'US'` |
| Logical OR | `amount <= 100 \|\| department == 'HR'` |
| String contains | `contains(department, 'Eng')` |
| String starts with | `startsWith(employee_name, 'J')` |
| String ends with | `endsWith(email, '.com')` |
| Default catch-all | `DEFAULT` |

> Rules are evaluated in **priority order** (ascending). The first matching rule wins.
> Always add a `DEFAULT` rule as the last fallback.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND                           │
│  React 18 + Vite  │  Zustand  │  GSAP + Framer Motion  │
│  DnD Kit          │  Axios    │  react-hot-toast        │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP (REST API)
┌────────────────────────▼────────────────────────────────┐
│                      BACKEND                            │
│  Express.js  │  express-validator  │  helmet + cors     │
│  morgan      │  express-async-errors                    │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │               RULE ENGINE                        │   │
│  │  validateCondition() → evaluateCondition()       │   │
│  │  run() [async, fire-and-forget]                  │   │
│  │  Loop detection + MAX_ITERATIONS guard           │   │
│  └─────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────┘
                         │ pg Pool
┌────────────────────────▼────────────────────────────────┐
│                    PostgreSQL                           │
│  workflows │ steps │ rules │ executions                 │
│  uuid-ossp │ JSONB  │ TIMESTAMPTZ │ CASCADE deletes      │
└─────────────────────────────────────────────────────────┘
```

---

## 📄 License

MIT
