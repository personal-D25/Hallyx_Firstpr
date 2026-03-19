-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Workflows table
CREATE TABLE workflows (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  description   TEXT,
  version       INTEGER NOT NULL DEFAULT 1,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  input_schema  JSONB NOT NULL DEFAULT '{}',
  start_step_id UUID,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Steps table
CREATE TABLE steps (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  name        VARCHAR(255) NOT NULL,
  step_type   VARCHAR(20) NOT NULL
              CHECK (step_type IN ('task','approval','notification')),
  step_order  INTEGER NOT NULL DEFAULT 0,
  metadata    JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Rules table
CREATE TABLE rules (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  step_id      UUID NOT NULL REFERENCES steps(id) ON DELETE CASCADE,
  condition    TEXT NOT NULL,
  next_step_id UUID REFERENCES steps(id) ON DELETE SET NULL,
  priority     INTEGER NOT NULL DEFAULT 99,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Executions table
CREATE TABLE executions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_id      UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  workflow_version INTEGER NOT NULL,
  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN
                   ('pending','in_progress','completed','failed','canceled')),
  data             JSONB NOT NULL DEFAULT '{}',
  logs             JSONB NOT NULL DEFAULT '[]',
  current_step_id  UUID REFERENCES steps(id),
  retries          INTEGER NOT NULL DEFAULT 0,
  triggered_by     VARCHAR(255) DEFAULT 'system',
  started_at       TIMESTAMPTZ,
  ended_at         TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Add FK from workflows to steps (after steps table exists)
ALTER TABLE workflows
  ADD CONSTRAINT fk_start_step
  FOREIGN KEY (start_step_id) REFERENCES steps(id) ON DELETE SET NULL;
