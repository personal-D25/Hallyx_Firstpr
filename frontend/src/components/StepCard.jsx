import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GripVertical, Star, Edit2, Trash2, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import StepTypeBadge from './ui/StepTypeBadge';
import ConfirmModal from './ui/ConfirmModal';
import { updateStep, deleteStep } from '../api/axios';
import toast from 'react-hot-toast';

const StepCard = ({ step, index, isStartStep, workflowId, onUpdate, onDelete, onOpenRules, onSetStart }) => {
  const [isEditing,    setIsEditing]    = useState(false);
  const [isDeleting,   setIsDeleting]   = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [editForm,     setEditForm]     = useState({
    name:      step.name,
    step_type: step.step_type,
    metadata:  JSON.stringify(step.metadata || {}, null, 2),
  });
  const [metaError, setMetaError] = useState('');

  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging,
  } = useSortable({ id: step.id });

  const style = {
    transform:  CSS.Transform.toString(transform),
    transition,
    opacity:    isDragging ? 0.5 : 1,
    zIndex:     isDragging ? 99 : 'auto',
  };

  const handleSave = async () => {
    let parsedMeta = {};
    if (editForm.metadata.trim()) {
      try {
        parsedMeta = JSON.parse(editForm.metadata);
      } catch {
        setMetaError('Invalid JSON');
        return;
      }
    }
    setMetaError('');
    if (step.id.toString().startsWith('temp-')) {
      onUpdate({
        ...step,
        name:      editForm.name,
        step_type: editForm.step_type,
        metadata:  parsedMeta,
      });
      setIsEditing(false);
      toast.success('Step updated (draft)');
      return;
    }

    try {
      const res = await updateStep(step.id, {
        name:      editForm.name,
        step_type: editForm.step_type,
        metadata:  parsedMeta,
      });
      onUpdate(res.data);
      setIsEditing(false);
      toast.success('Step updated');
    } catch {
      // handled by axios
    }
  };

  const handleDelete = async () => {
    if (step.id.toString().startsWith('temp-')) {
      onDelete(step.id);
      toast.success('Step removed from draft');
      setShowConfirm(false);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteStep(step.id);
      onDelete(step.id);
      toast.success('Step deleted');
    } catch {
      // handled by axios
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  return (
    <>
      <motion.div
        ref={setNodeRef}
        style={{ ...style, marginBottom: 8 }}
        layout
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -10 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <div className="glass-panel" style={{ padding: '12px 16px' }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Drag handle */}
            <button
              className="btn-icon"
              style={{ cursor: 'grab', touchAction: 'none', color: 'var(--text-muted)' }}
              {...attributes}
              {...listeners}
            >
              <GripVertical size={16} />
            </button>

            {/* Order badge */}
            <div style={{
              width: 26, height: 26, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--violet), #9B5DE5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
            }}>
              {index + 1}
            </div>

            {/* Step name */}
            <span style={{ flex: 1, fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {step.name}
            </span>

            {/* Type badge */}
            <StepTypeBadge type={step.step_type} />

            {/* Start step star */}
            <button
              className="btn-icon"
              onClick={() => onSetStart(step.id)}
              title={isStartStep ? 'This is the start step' : 'Set as start step'}
              style={{ color: isStartStep ? '#F59E0B' : 'var(--text-muted)' }}
            >
              <Star size={14} fill={isStartStep ? '#F59E0B' : 'none'} />
            </button>

            {/* Rules button */}
            <button
              className="btn-ghost"
              onClick={() => onOpenRules(step)}
              style={{ padding: '4px 10px', fontSize: 12 }}
            >
              <BookOpen size={12} />
              Rules ({step.rules?.length || 0})
            </button>

            {/* Edit toggle */}
            <button className="btn-icon" onClick={() => setIsEditing(!isEditing)}>
              {isEditing ? <ChevronUp size={14} /> : <Edit2 size={14} />}
            </button>

            {/* Delete */}
            <button
              className="btn-icon"
              onClick={() => setShowConfirm(true)}
              style={{ color: '#FCA5A5' }}
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* Edit form (inline expand) */}
          <AnimatePresence>
            {isEditing && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Step Name</label>
                    <input
                      className="glass-input"
                      value={editForm.name}
                      onChange={(e) => setEditForm(f => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Step Type</label>
                    <select
                      className="glass-input"
                      value={editForm.step_type}
                      onChange={(e) => setEditForm(f => ({ ...f, step_type: e.target.value }))}
                    >
                      <option value="task">Task</option>
                      <option value="approval">Approval</option>
                      <option value="notification">Notification</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Metadata (JSON)</label>
                    <textarea
                      className={`glass-input ${metaError ? 'error' : ''}`}
                      value={editForm.metadata}
                      onChange={(e) => { setEditForm(f => ({ ...f, metadata: e.target.value })); setMetaError(''); }}
                      rows={4}
                      style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                    />
                    {metaError && <span className="form-error">{metaError}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="btn-ghost" onClick={() => setIsEditing(false)}>Cancel</button>
                    <button className="btn-primary" onClick={handleSave}>Save</button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <ConfirmModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Step"
        message={`Delete step "${step.name}"? All associated rules will also be removed.`}
        confirmText="Delete"
        isLoading={isDeleting}
        variant="danger"
      />
    </>
  );
};

export default StepCard;
