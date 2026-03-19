-- =============================================
-- SEED: Workflow Automation System Demo Data
-- =============================================

DO $$
DECLARE
  -- Workflow IDs
  wf1_id UUID;
  wf2_id UUID;

  -- Workflow 1 Step IDs
  step_manager_approval UUID;
  step_finance_notif UUID;
  step_ceo_approval UUID;
  step_task_rejection UUID;

  -- Workflow 2 Step IDs
  step_hr_review UUID;
  step_it_setup UUID;
  step_onboarding_complete UUID;

BEGIN

  -- =============================================
  -- WORKFLOW 1: Expense Approval
  -- =============================================
  INSERT INTO workflows (name, description, input_schema)
  VALUES (
    'Expense Approval',
    'Automated expense approval workflow based on amount, country, department, and priority.',
    '{
      "amount":     { "type": "number",  "required": true },
      "country":    { "type": "string",  "required": true },
      "department": { "type": "string",  "required": false },
      "priority":   { "type": "string",  "required": true, "allowed_values": ["High","Medium","Low"] }
    }'::jsonb
  )
  RETURNING id INTO wf1_id;

  -- Steps for Workflow 1
  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf1_id, 'Manager Approval', 'approval', 1, '{"approver": "manager@company.com", "timeout_hours": 48}'::jsonb)
  RETURNING id INTO step_manager_approval;

  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf1_id, 'Finance Notification', 'notification', 2, '{"notify_to": "finance@company.com", "template": "expense_high_value"}'::jsonb)
  RETURNING id INTO step_finance_notif;

  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf1_id, 'CEO Approval', 'approval', 3, '{"approver": "ceo@company.com", "timeout_hours": 72}'::jsonb)
  RETURNING id INTO step_ceo_approval;

  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf1_id, 'Task Rejection', 'task', 4, '{"action": "send_rejection_email", "template": "expense_rejected"}'::jsonb)
  RETURNING id INTO step_task_rejection;

  -- Set start step for Workflow 1
  UPDATE workflows SET start_step_id = step_manager_approval WHERE id = wf1_id;

  -- Rules for Manager Approval step
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_manager_approval, 'amount > 100 && country == ''US'' && priority == ''High''', step_finance_notif,    1),
    (step_manager_approval, 'amount <= 100 || department == ''HR''',                      step_ceo_approval,    2),
    (step_manager_approval, 'priority == ''Low'' && country != ''US''',                   step_task_rejection,  3),
    (step_manager_approval, 'DEFAULT',                                                     step_task_rejection,  4);

  -- Rules for Finance Notification (next = null = end of workflow)
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_finance_notif, 'DEFAULT', NULL, 1);

  -- Rules for CEO Approval (next = null = end of workflow)
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_ceo_approval, 'DEFAULT', NULL, 1);

  -- Rules for Task Rejection (next = null = end of workflow)
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_task_rejection, 'DEFAULT', NULL, 1);

  -- =============================================
  -- WORKFLOW 2: Employee Onboarding
  -- =============================================
  INSERT INTO workflows (name, description, input_schema)
  VALUES (
    'Employee Onboarding',
    'Streamlined employee onboarding workflow for new hires across departments.',
    '{
      "employee_name": { "type": "string", "required": true },
      "department":    { "type": "string", "required": true },
      "start_date":    { "type": "string", "required": true }
    }'::jsonb
  )
  RETURNING id INTO wf2_id;

  -- Steps for Workflow 2
  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf2_id, 'HR Review', 'approval', 1, '{"approver": "hr@company.com", "timeout_hours": 24}'::jsonb)
  RETURNING id INTO step_hr_review;

  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf2_id, 'IT Setup Notification', 'notification', 2, '{"notify_to": "it@company.com", "template": "new_employee_setup"}'::jsonb)
  RETURNING id INTO step_it_setup;

  INSERT INTO steps (workflow_id, name, step_type, step_order, metadata)
  VALUES (wf2_id, 'Onboarding Complete', 'task', 3, '{"action": "send_welcome_email", "template": "onboarding_complete"}'::jsonb)
  RETURNING id INTO step_onboarding_complete;

  -- Set start step for Workflow 2
  UPDATE workflows SET start_step_id = step_hr_review WHERE id = wf2_id;

  -- Rules for HR Review
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_hr_review, 'department == ''Engineering''', step_it_setup,            1),
    (step_hr_review, 'DEFAULT',                       step_onboarding_complete, 2);

  -- Rules for IT Setup Notification (next = null = end of workflow)
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_it_setup, 'DEFAULT', NULL, 1);

  -- Rules for Onboarding Complete (next = null = end of workflow)
  INSERT INTO rules (step_id, condition, next_step_id, priority) VALUES
    (step_onboarding_complete, 'DEFAULT', NULL, 1);

  RAISE NOTICE 'Seed completed successfully. Workflow 1 ID: %, Workflow 2 ID: %', wf1_id, wf2_id;

END $$;
