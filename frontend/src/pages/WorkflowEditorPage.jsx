import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { getWorkflow, createWorkflow, updateWorkflow, createStep, updateStep } from '../api/axios';
import StepCard from '../components/StepCard';
import RuleEditor from '../components/RuleEditor';
import useGsapEntrance from '../hooks/useGsapEntrance';
import toast from 'react-hot-toast';

const DEFAULT_SCHEMA_FIELD = () => ({ name: '', type: 'string', required: false, allowed_values: '' });

const METADATA_TEMPLATES = {
  task: { action: "send_email", to: "{{user_email}}" },
  approval: { approver_role: "manager", timeout_hours: 24 },
  notification: { channel: "slack", message: "A new request requires your attention" },
};

const WorkflowEditorPage = () => {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const isEdit    = Boolean(id);

  const [loading, setLoading]    = useState(isEdit);
  const [saving,  setSaving]     = useState(false);
  const [workflow, setWorkflow]  = useState({ start_step_id: null });
  const [steps,   setSteps]      = useState([]);
  const [ruleStep, setRuleStep]  = useState(null); // step for rule drawer

  // Form state
  const [form, setForm] = useState({ name: '', description: '', is_active: true });
  const [schemaFields, setSchemaFields] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  // Add step form
  const [showAddStep, setShowAddStep]  = useState(false);
  const [addStepForm, setAddStepForm]  = useState({ name: '', step_type: 'task', metadata: '{}' });
  const [addingStep, setAddingStep]    = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useGsapEntrance('.editor-section', { stagger: 0.08 });

  useEffect(() => {
    if (!isEdit) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getWorkflow(id);
        const wf  = res.data || res;
        setWorkflow(wf);
        setForm({ name: wf.name, description: wf.description || '', is_active: wf.is_active });
        setSteps(wf.steps || []);
        // Parse input_schema → form fields
        const fields = Object.entries(wf.input_schema || {}).map(([name, def]) => ({
          name,
          type:           def.type || 'string',
          required:       def.required || false,
          allowed_values: (def.allowed_values || []).join(', '),
        }));
        setSchemaFields(fields);
      } catch {
        navigate('/workflows');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit, navigate]);

  // Build input_schema from fields
  const buildSchema = () => {
    const schema = {};
    schemaFields.forEach(f => {
      if (!f.name.trim()) return;
      const def = { type: f.type, required: f.required };
      if (f.type === 'string' && f.allowed_values.trim()) {
        def.allowed_values = f.allowed_values.split(',').map(v => v.trim()).filter(Boolean);
      }
      schema[f.name.trim()] = def;
    });
    return schema;
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        input_schema: buildSchema(),
        is_active: form.is_active
      };

      if (isEdit) {
        await updateWorkflow(id, payload);
        toast.success('Workflow updated!');
      } else {
        // For new workflows, send the steps as well
        payload.steps = steps;
        await createWorkflow(payload);
        toast.success('Workflow created with steps!');
      }
      navigate('/workflows');
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleAddStep = async () => {
    if (!addStepForm.name.trim()) { toast.error('Step name is required'); return; }
    let metadata = {};
    try { metadata = JSON.parse(addStepForm.metadata || '{}'); } catch { toast.error('Invalid metadata JSON'); return; }

    if (isEdit) {
      setAddingStep(true);
      try {
        const res    = await createStep(id, { name: addStepForm.name, step_type: addStepForm.step_type, metadata });
        const newStep = { ...res.data, rules: [] };
        setSteps(prev => [...prev, newStep]);
        if (!workflow?.start_step_id) setWorkflow(w => ({ ...w, start_step_id: newStep.id }));
        setAddStepForm({ name: '', step_type: 'task', metadata: '{}' });
        setShowAddStep(false);
        toast.success('Step added');
      } catch {
        // handled
      } finally {
        setAddingStep(false);
      }
    } else {
      // For new workflows, just add to local state
      const newStep = {
        id: `temp-${Date.now()}`,
        name: addStepForm.name,
        step_type: addStepForm.step_type,
        metadata,
        step_order: steps.length + 1,
        rules: []
      };
      setSteps(prev => [...prev, newStep]);
      setAddStepForm({ name: '', step_type: 'task', metadata: '{}' });
      setShowAddStep(false);
      toast.success('Step added to local draft');
    }
  };

  const handleLoadTemplate = () => {
    const template = METADATA_TEMPLATES[addStepForm.step_type];
    if (template) {
      setAddStepForm(f => ({ ...f, metadata: JSON.stringify(template, null, 2) }));
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!active || !over || active.id === over.id) return;
    const oldIdx = steps.findIndex(s => s.id === active.id);
    const newIdx = steps.findIndex(s => s.id === over.id);
    const reordered = arrayMove(steps, oldIdx, newIdx);
    setSteps(reordered);
    await Promise.all(reordered.map((s, i) => updateStep(s.id, { step_order: i + 1 })));
    toast.success('Step order saved');
  };

  const handleSetStart = async (stepId) => {
    if (isEdit) {
      await updateWorkflow(id, { start_step_id: stepId });
      setWorkflow(w => ({ ...w, start_step_id: stepId }));
      toast.success('Start step updated');
    } else {
      setWorkflow(w => ({ ...w, start_step_id: stepId }));
      toast.success('Start step updated (local)');
    }
  };

  const handleStepUpdate = (updated) => {
    setSteps(prev => prev.map(s => s.id === updated.id ? { ...s, ...updated } : s));
    if (ruleStep && ruleStep.id === updated.id) {
      setRuleStep(prev => ({ ...prev, ...updated }));
    }
  };

  const handleStepDelete = (stepId) => {
    setSteps(prev => prev.filter(s => s.id !== stepId));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <>
      {/* Rule editor drawer */}
      <AnimatePresence>
        {ruleStep && (
          <RuleEditor
            step={ruleStep}
            steps={steps}
            onClose={() => setRuleStep(null)}
            onUpdateStep={handleStepUpdate}
          />
        )}
      </AnimatePresence>

      <div className="page-wrapper">
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

          {/* LEFT PANEL — 40% */}
          <div className="editor-section" style={{ width: '40%', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <button className="btn-ghost" onClick={() => navigate('/workflows')} style={{ marginBottom: 16 }}>
                <ArrowLeft size={14} /> Back
              </button>
              <h1 className="page-title">
                {isEdit ? `Edit Workflow${workflow ? ` — v${workflow.version}` : ''}` : 'New Workflow'}
              </h1>
            </div>

            {/* Metadata form */}
            <div className="glass-panel" style={{ padding: 24 }}>
              <p className="section-title">Workflow Details</p>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  className={`glass-input ${formErrors.name ? 'error' : ''}`}
                  placeholder="e.g. Expense Approval"
                  value={form.name}
                  onChange={(e) => { setForm(f => ({ ...f, name: e.target.value })); setFormErrors(e => ({ ...e, name: '' })); }}
                />
                {formErrors.name && <span className="form-error">{formErrors.name}</span>}
              </div>

              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Description</label>
                <textarea
                  className="glass-input"
                  placeholder="Describe what this workflow does..."
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>

              {isEdit && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Active</label>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm(f => ({ ...f, is_active: e.target.checked }))}
                    style={{ width: 16, height: 16, cursor: 'pointer', accentColor: 'var(--violet)' }}
                  />
                </div>
              )}

              {/* Input Schema Builder */}
              <div>
                <p className="section-title" style={{ marginBottom: 12 }}>Input Schema</p>
                {schemaFields.map((field, i) => (
                  <motion.div
                    key={i}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'flex-start' }}
                  >
                    <input
                      className="glass-input"
                      placeholder="field_name"
                      value={field.name}
                      onChange={(e) => {
                        const copy = [...schemaFields];
                        copy[i] = { ...copy[i], name: e.target.value };
                        setSchemaFields(copy);
                      }}
                      style={{ flex: 2 }}
                    />
                    <select
                      className="glass-input"
                      value={field.type}
                      onChange={(e) => {
                        const copy = [...schemaFields];
                        copy[i] = { ...copy[i], type: e.target.value };
                        setSchemaFields(copy);
                      }}
                      style={{ flex: 1 }}
                    >
                      <option value="string">string</option>
                      <option value="number">number</option>
                      <option value="boolean">boolean</option>
                    </select>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingTop: 8, flexShrink: 0 }}>
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => {
                          const copy = [...schemaFields];
                          copy[i] = { ...copy[i], required: e.target.checked };
                          setSchemaFields(copy);
                        }}
                        style={{ accentColor: 'var(--violet)', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>req</span>
                    </div>
                    <button
                      className="btn-icon"
                      style={{ color: '#FCA5A5', paddingTop: 6 }}
                      onClick={() => setSchemaFields(prev => prev.filter((_, j) => j !== i))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </motion.div>
                ))}
                {schemaFields.some(f => f.type === 'string' && f.name) && (
                  <div style={{ marginBottom: 10 }}>
                    {schemaFields.map((field, i) => field.type === 'string' && field.name ? (
                      <div key={i} className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label" style={{ fontSize: 11 }}>Allowed values for "{field.name}" (comma-separated)</label>
                        <input
                          className="glass-input"
                          placeholder="High, Medium, Low"
                          value={field.allowed_values}
                          onChange={(e) => {
                            const copy = [...schemaFields];
                            copy[i] = { ...copy[i], allowed_values: e.target.value };
                            setSchemaFields(copy);
                          }}
                          style={{ fontSize: 12 }}
                        />
                      </div>
                    ) : null)}
                  </div>
                )}
                <button
                  className="btn-ghost"
                  onClick={() => setSchemaFields(prev => [...prev, DEFAULT_SCHEMA_FIELD()])}
                  style={{ fontSize: 12, marginTop: 4 }}
                >
                  <Plus size={12} /> Add Field
                </button>
              </div>
            </div>

            {/* Save button */}
            <button className="btn-primary" onClick={handleSave} disabled={saving} style={{ width: '100%', padding: '12px 20px' }}>
              {saving ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Saving...</> : isEdit ? 'Save Changes' : 'Create Workflow'}
            </button>
          </div>

          {/* Glow divider */}
          <div className="glow-divider" />

          {/* RIGHT PANEL — 60% */}
          <div className="editor-section" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 48 }}>
              <p className="page-title" style={{ fontSize: 22 }}>Steps</p>
              <button className="btn-ghost" onClick={() => setShowAddStep(s => !s)}>
                <Plus size={14} /> Add Step
              </button>
            </div>


            {/* Add step inline form */}
            <AnimatePresence>
              {showAddStep && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="glass-panel" style={{ padding: 20, marginBottom: 8 }}>
                    <p className="section-title" style={{ marginBottom: 14 }}>New Step</p>
                    <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                      <div className="form-group" style={{ flex: 2 }}>
                        <label className="form-label">Name</label>
                        <input className="glass-input" placeholder="Step name" value={addStepForm.name} onChange={(e) => setAddStepForm(f => ({ ...f, name: e.target.value }))} />
                      </div>
                      <div className="form-group" style={{ flex: 1 }}>
                        <label className="form-label">Type</label>
                        <select className="glass-input" value={addStepForm.step_type} onChange={(e) => setAddStepForm(f => ({ ...f, step_type: e.target.value }))}>
                          <option value="task">Task</option>
                          <option value="approval">Approval</option>
                          <option value="notification">Notification</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <label className="form-label" style={{ marginBottom: 0 }}>Metadata (JSON, optional)</label>
                        <button className="btn-ghost" style={{ fontSize: 11, padding: '2px 8px' }} onClick={handleLoadTemplate}>
                          Load Template
                        </button>
                      </div>
                      <textarea className="glass-input" rows={4} value={addStepForm.metadata} onChange={(e) => setAddStepForm(f => ({ ...f, metadata: e.target.value }))} style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button className="btn-ghost" onClick={() => setShowAddStep(false)}>Cancel</button>
                      <button className="btn-primary" onClick={handleAddStep} disabled={addingStep}>
                        {addingStep ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Adding...</> : 'Add Step'}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Steps DnD list */}
            {steps.length === 0 ? (
              <div className="glass-panel" style={{ padding: 40, textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No steps yet. Add your first step above.</p>
              </div>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <AnimatePresence>
                    {steps.map((step, i) => (
                      <StepCard
                        key={step.id}
                        step={step}
                        index={i}
                        isStartStep={workflow?.start_step_id === step.id || (!workflow?.start_step_id && i === 0)}
                        workflowId={id}
                        onUpdate={handleStepUpdate}
                        onDelete={handleStepDelete}
                        onOpenRules={setRuleStep}
                        onSetStart={handleSetStart}
                      />
                    ))}
                  </AnimatePresence>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default WorkflowEditorPage;
