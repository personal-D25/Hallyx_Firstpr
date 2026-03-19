import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Play, Trash2, Copy, ChevronLeft, ChevronRight } from 'lucide-react';
import StatusBadge from './ui/StatusBadge';
import ConfirmModal from './ui/ConfirmModal';
import { deleteWorkflow } from '../api/axios';
import toast from 'react-hot-toast';

const WorkflowTable = ({ workflows, total, page, totalPages, onPageChange, onRefresh }) => {
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting,   setIsDeleting]   = useState(false);

  const handleCopyId = (id) => {
    navigator.clipboard.writeText(id);
    toast.success('UUID copied!', { duration: 2000 });
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteWorkflow(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      onRefresh();
    } catch {
      // error handled by axios interceptor
    } finally {
      setIsDeleting(false);
    }
  };

  const start = (page - 1) * 10 + 1;
  const end   = Math.min(page * 10, total);

  if (workflows.length === 0) {
    return null; // Parent handles empty state
  }

  return (
    <div className="glass-panel" style={{ overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table className="glass-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Steps</th>
              <th>Version</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {workflows.map((wf) => (
              <tr
                key={wf.id}
                className="workflow-row"
                style={{ cursor: 'default' }}
              >
                {/* ID */}
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <code className="mono" style={{ letterSpacing: '0.02em' }}>
                      {wf.id.slice(0, 8)}...
                    </code>
                    <button
                      className="btn-icon"
                      onClick={() => handleCopyId(wf.id)}
                      title="Copy full UUID"
                      style={{ padding: 4 }}
                    >
                      <Copy size={12} />
                    </button>
                  </div>
                </td>

                {/* Name */}
                <td>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    {wf.name}
                  </span>
                  {wf.description && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {wf.description.length > 50 ? wf.description.slice(0, 50) + '…' : wf.description}
                    </p>
                  )}
                </td>

                {/* Step count */}
                <td>
                  <span className="badge badge-task" style={{ width: 'fit-content' }}>
                    {wf.step_count || 0} steps
                  </span>
                </td>

                {/* Version */}
                <td>
                  <span className="badge badge-pending">v{wf.version}</span>
                </td>

                {/* Status */}
                <td>
                  <StatusBadge status={wf.is_active ? 'active' : 'inactive'} />
                </td>

                {/* Created */}
                <td>
                  <span className="mono">
                    {new Date(wf.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric'
                    })}
                  </span>
                </td>

                {/* Actions */}
                <td>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {/* Edit */}
                    <button
                      onClick={() => navigate(`/workflows/${wf.id}/edit`)}
                      title="Edit workflow"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 12px', borderRadius: 8, cursor: 'pointer',
                        fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif',
                        background: 'rgba(255,255,255,0.07)',
                        border: '1px solid rgba(255,255,255,0.15)',
                        color: 'rgba(255,255,255,0.85)',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.13)';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                        e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
                      }}
                    >
                      <Edit2 size={12} /> Edit
                    </button>

                    {/* Run */}
                    <button
                      onClick={() => navigate(`/workflows/${wf.id}/execute`)}
                      title="Execute workflow"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 12px', borderRadius: 8, cursor: 'pointer',
                        fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif',
                        background: 'rgba(6,182,212,0.15)',
                        border: '1px solid rgba(6,182,212,0.35)',
                        color: '#67E8F9',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = 'rgba(6,182,212,0.28)';
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'rgba(6,182,212,0.15)';
                        e.currentTarget.style.color = '#67E8F9';
                      }}
                    >
                      <Play size={12} /> Run
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => setDeleteTarget(wf)}
                      title="Delete workflow"
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                        padding: '5px 12px', borderRadius: 8, cursor: 'pointer',
                        fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif',
                        background: 'rgba(239,68,68,0.15)',
                        border: '1px solid rgba(239,68,68,0.4)',
                        color: '#FCA5A5',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = 'rgba(239,68,68,0.30)';
                        e.currentTarget.style.color = '#fff';
                        e.currentTarget.style.borderColor = 'rgba(239,68,68,0.7)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'rgba(239,68,68,0.15)';
                        e.currentTarget.style.color = '#FCA5A5';
                        e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)';
                      }}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">
            Showing {start}–{end} of {total} workflows
          </span>
          <div className="pagination-controls">
            <button
              className="btn-ghost"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              style={{ padding: '6px 10px' }}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  className={`page-pill ${p === page ? 'active' : ''}`}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              );
            })}
            <button
              className="btn-ghost"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              style={{ padding: '6px 10px' }}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Workflow"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All steps, rules, and execution history will be permanently removed.`}
        confirmText="Delete"
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  );
};

export default WorkflowTable;
