import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, GripVertical, Trash2, Plus, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { getRules, createRule, updateRule, deleteRule } from '../api/axios';
import ConfirmModal from './ui/ConfirmModal';
import toast from 'react-hot-toast';

// ── Condition syntax validator (mirroring backend logic) ───────────────
function validateConditionClient(condition) {
  if (!condition || condition.trim() === '') return { valid: false, error: 'Condition cannot be empty' };
  if (condition.trim() === 'DEFAULT') return { valid: true };
  try {
    const transformed = condition
      .replace(/contains\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.includes($2)')
      .replace(/startsWith\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.startsWith($2)')
      .replace(/endsWith\s*\(\s*(\w+)\s*,\s*(['"][^'"]*['"])\s*\)/g, '$1.endsWith($2)');
    // eslint-disable-next-line no-new-func
    new Function('return (' + transformed + ')');
    return { valid: true };
  } catch (e) {
    return { valid: false, error: e.message };
  }
}

// ── Single sortable rule row ───────────────────────────────────────────
const RuleRow = ({ rule, steps, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: rule.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const isDefault = rule.condition === 'DEFAULT';
  const nextStep  = steps.find(s => s.id === rule.next_step_id);

  return (
    <motion.div
      ref={setNodeRef}
      style={{ ...style, marginBottom: 8 }}
      className={`rule-row-new ${isDragging ? '' : ''}`}
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div style={{
        display:      'flex',
        alignItems:   'center',
        gap:          10,
        padding:      '10px 14px',
        borderRadius: 10,
        background:   isDefault ? 'rgba(245,158,11,0.08)' : 'rgba(255,255,255,0.04)',
        border:       isDefault ? '1px solid rgba(245,158,11,0.25)' : '1px solid rgba(255,255,255,0.07)',
      }}>
        <button className="btn-icon" style={{ cursor: isDefault ? 'not-allowed' : 'grab', opacity: isDefault ? 0.3 : 1 }} {...(isDefault ? {} : { ...attributes, ...listeners })}>
          <GripVertical size={14} />
        </button>
        <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'rgba(124,58,237,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#A78BFA', flexShrink: 0 }}>
          {rule.priority}
        </span>
        <code style={{ flex: 1, fontSize: 12, fontFamily: 'var(--font-mono)', color: isDefault ? '#FCD34D' : 'var(--text-primary)', background: 'rgba(255,255,255,0.04)', padding: '4px 8px', borderRadius: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {rule.condition}
        </code>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          → {nextStep?.name || rule.next_step_name || 'End of Workflow'}
        </span>
        <button className="btn-icon" onClick={() => onDelete(rule.id)} style={{ color: '#FCA5A5' }}>
          <Trash2 size={13} />
        </button>
      </div>
    </motion.div>
  );
};

// ── Main RuleEditor drawer ─────────────────────────────────────────────
const RuleEditor = ({ step, steps, onClose, onUpdateStep }) => {
  const [rules,         setRules]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [addForm,       setAddForm]       = useState({ condition: '', next_step_id: '', priority: '' });
  const [condError,     setCondError]     = useState('');
  const [showHelper,    setShowHelper]    = useState(false);
  const [deleteTarget,  setDeleteTarget]  = useState(null);
  const [isAdding,      setIsAdding]      = useState(false);

  const isTemp = step.id.toString().startsWith('temp-');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    if (isTemp) {
      setRules(step.rules || []);
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const res = await getRules(step.id);
        setRules(res.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [step.id, isTemp, step.rules]);

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!active || !over || active.id === over.id) return;

    const nonDefault = rules.filter(r => r.condition !== 'DEFAULT');
    const defaultRule = rules.find(r => r.condition === 'DEFAULT');
    const oldIdx = nonDefault.findIndex(r => r.id === active.id);
    const newIdx = nonDefault.findIndex(r => r.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;

    const reordered = arrayMove(nonDefault, oldIdx, newIdx);
    const finalOrder = defaultRule ? [...reordered, defaultRule] : reordered;

    // Update priorities
    const updated = finalOrder.map((r, i) => ({
      ...r,
      priority: r.condition === 'DEFAULT' ? 999 : i + 1
    }));

    setRules(updated);

    if (isTemp) {
      onUpdateStep({ ...step, rules: updated });
      toast.success('Rule order updated (draft)');
      return;
    }

    // Persist new priorities
    await Promise.all(
      updated.map((r) => updateRule(r.id, { priority: r.priority }))
    );
    toast.success('Rule order saved');
  };

  const handleConditionBlur = () => {
    if (!addForm.condition.trim()) return;
    const result = validateConditionClient(addForm.condition);
    setCondError(result.valid ? '' : result.error || 'Invalid condition syntax');
  };

  const handleAdd = async () => {
    const result = validateConditionClient(addForm.condition);
    if (!result.valid) { setCondError(result.error || 'Invalid syntax'); return; }

    const nonDefault = rules.filter(r => r.condition !== 'DEFAULT');
    const nextPriority = addForm.priority
      ? parseInt(addForm.priority, 10)
      : nonDefault.length + 1;

    if (isTemp) {
      const newRule = {
        id: `temp-rule-${Date.now()}`,
        condition:    addForm.condition,
        next_step_id: addForm.next_step_id || null,
        priority:     nextPriority,
      };
      const updatedRules = [...rules, newRule].sort((a, b) => a.priority - b.priority);
      setRules(updatedRules);
      onUpdateStep({ ...step, rules: updatedRules });
      setAddForm({ condition: '', next_step_id: '', priority: '' });
      setCondError('');
      toast.success('Rule added to draft');
      return;
    }

    setIsAdding(true);
    try {
      const res = await createRule(step.id, {
        condition:    addForm.condition,
        next_step_id: addForm.next_step_id || null,
        priority:     nextPriority,
      });
      setRules(prev => {
        const defaultRule = prev.find(r => r.condition === 'DEFAULT');
        const others = prev.filter(r => r.condition !== 'DEFAULT');
        const sorted = [...others, res.data].sort((a,b) => a.priority - b.priority);
        return defaultRule ? [...sorted, defaultRule] : sorted;
      });
      setAddForm({ condition: '', next_step_id: '', priority: '' });
      setCondError('');
      toast.success('Rule added');
    } catch {
      // handled
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async () => {
    if (isTemp) {
      const updatedRules = rules.filter(r => r.id !== deleteTarget);
      setRules(updatedRules);
      onUpdateStep({ ...step, rules: updatedRules });
      toast.success('Rule removed from draft');
      setDeleteTarget(null);
      return;
    }

    try {
      await deleteRule(deleteTarget);
      setRules(prev => prev.filter(r => r.id !== deleteTarget));
      toast.success('Rule deleted');
    } catch {
      // handled
    } finally {
      setDeleteTarget(null);
    }
  };

  const hasDefault   = rules.some(r => r.condition === 'DEFAULT');
  const sortableIds  = rules.filter(r => r.condition !== 'DEFAULT').map(r => r.id);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="overlay"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Drawer */}
      <motion.div
        initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: Math.min(500, window.innerWidth - 32),
          zIndex: 250,
          display: 'flex', flexDirection: 'column',
        }}
      >
        <div className="glass-panel" style={{ borderRadius: '16px 0 0 16px', height: '100%', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          {/* Header */}
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-glass)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Rules</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{step.name}</p>
            </div>
            <button className="btn-icon" onClick={onClose}><X size={18} /></button>
          </div>

          {/* Rules list */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
                <div className="spinner" />
              </div>
            ) : (
              <>
                {!hasDefault && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', marginBottom: 12 }}>
                    <AlertTriangle size={14} color="#FCD34D" />
                    <span style={{ fontSize: 12, color: '#FCD34D' }}>Add a DEFAULT rule to prevent execution failures.</span>
                  </div>
                )}
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                    <AnimatePresence>
                      {rules.map(rule => (
                        <RuleRow key={rule.id} rule={rule} steps={steps} onDelete={setDeleteTarget} />
                      ))}
                    </AnimatePresence>
                  </SortableContext>
                </DndContext>
                {rules.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '32px 0' }}>
                    No rules yet. Add a rule below.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Add rule form */}
          <div style={{ borderTop: '1px solid var(--border-glass)', padding: '16px 24px', flexShrink: 0 }}>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Condition <span className="required">*</span></label>
              <input
                className={`glass-input ${condError ? 'error' : ''}`}
                placeholder='amount > 100 && priority == "High"'
                value={addForm.condition}
                onChange={(e) => { setAddForm(f => ({ ...f, condition: e.target.value })); setCondError(''); }}
                onBlur={handleConditionBlur}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
              />
              {condError && <span className="form-error">{condError}</span>}
            </div>

            <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
              <div className="form-group" style={{ flex: 2 }}>
                <label className="form-label">Next Step</label>
                <select
                  className="glass-input"
                  value={addForm.next_step_id}
                  onChange={(e) => setAddForm(f => ({ ...f, next_step_id: e.target.value }))}
                >
                  <option value="">End of Workflow</option>
                  {steps.filter(s => s.id !== step.id).map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Priority</label>
                <input
                  className="glass-input"
                  type="number"
                  min="1"
                  placeholder="Auto"
                  value={addForm.priority}
                  onChange={(e) => setAddForm(f => ({ ...f, priority: e.target.value }))}
                />
              </div>
            </div>

            <button className="btn-primary" onClick={handleAdd} style={{ width: '100%' }} disabled={isAdding}>
              {isAdding ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Adding...</> : <><Plus size={14} /> Add Rule</>}
            </button>

            {/* Syntax helper */}
            <button
              className="btn-ghost"
              onClick={() => setShowHelper(h => !h)}
              style={{ width: '100%', marginTop: 8, justifyContent: 'center', fontSize: 12 }}
            >
              {showHelper ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              Condition Syntax Examples
            </button>
            <AnimatePresence>
              {showHelper && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                  style={{ overflow: 'hidden' }}
                >
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 12, marginTop: 8 }}>
                    {[
                      'amount > 100',
                      "country == 'US' && priority == 'High'",
                      'amount <= 100 || department == \'HR\'',
                      "contains(department, 'Eng')",
                      "startsWith(employee_name, 'J')",
                      'DEFAULT',
                    ].map(ex => (
                      <code key={ex} style={{ display: 'block', fontSize: 11, fontFamily: 'var(--font-mono)', color: '#A78BFA', marginBottom: 4 }}>
                        {ex}
                      </code>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Rule"
        message="Delete this rule? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
      />
    </>
  );
};

export default RuleEditor;
