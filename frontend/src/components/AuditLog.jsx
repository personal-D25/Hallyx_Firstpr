import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import StatusBadge from './ui/StatusBadge';
import toast from 'react-hot-toast';

const formatDate = (ts) => {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const getDuration = (start, end) => {
  if (!start || !end) return '—';
  const ms = new Date(end) - new Date(start);
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
};

// ── Inline log accordion for a single execution ────────────────────────
const LogAccordion = ({ logs }) => {
  const [openIdx, setOpenIdx] = useState(null);
  if (!logs || logs.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '12px 0' }}>No log entries yet.</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {logs.map((entry, i) => (
        <div key={i} style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
          <button
            style={{
              width: '100%', padding: '10px 14px',
              display: 'flex', alignItems: 'center', gap: 10,
              background: 'rgba(255,255,255,0.03)', border: 'none', cursor: 'pointer',
              textAlign: 'left',
            }}
            onClick={() => setOpenIdx(openIdx === i ? null : i)}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
              {entry.step_name || `Step ${i + 1}`}
            </span>
            <span className={`badge ${entry.status === 'failed' ? 'badge-failed' : 'badge-completed'}`} style={{ fontSize: 11 }}>
              {entry.status}
            </span>
            {entry.duration_ms !== undefined && (
              <code style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {entry.duration_ms}ms
              </code>
            )}
            {openIdx === i ? <ChevronUp size={13} color="var(--text-muted)" /> : <ChevronDown size={13} color="var(--text-muted)" />}
          </button>

          <AnimatePresence>
            {openIdx === i && (
              <motion.div
                initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
                transition={{ duration: 0.2 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ padding: '12px 14px', background: 'rgba(0,0,0,0.15)' }}>
                  {/* Rules */}
                  {entry.evaluated_rules?.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Evaluated Rules</p>
                      {entry.evaluated_rules.map((r, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          {r.result ? <CheckCircle2 size={12} color="#10B981" /> : <XCircle size={12} color="#EF4444" />}
                          <code style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: r.result ? '#6EE7B7' : 'var(--text-muted)', flex: 1 }}>
                            {r.condition}
                          </code>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Next step */}
                  {entry.selected_next_step && (
                    <p style={{ fontSize: 12, color: '#A78BFA', marginBottom: 6 }}>
                      → {entry.selected_next_step}
                    </p>
                  )}
                  {/* Error */}
                  {entry.error_message && (
                    <div style={{ padding: '6px 10px', background: 'rgba(239,68,68,0.1)', borderRadius: 6, border: '1px solid rgba(239,68,68,0.2)' }}>
                      <span style={{ fontSize: 12, color: '#FCA5A5' }}>{entry.error_message}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
};

// ── Main AuditLog table ────────────────────────────────────────────────
const AuditLog = ({ executions, total, page, totalPages, onPageChange }) => {
  const [openRow, setOpenRow] = useState(null);

  const handleCopyId = (id) => {
    navigator.clipboard.writeText(id);
    toast.success('Copied!', { duration: 2000 });
  };

  const start = (page - 1) * 10 + 1;
  const end   = Math.min(page * 10, total);

  if (executions.length === 0) return null;

  return (
    <div className="glass-panel" style={{ overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table className="glass-table">
          <thead>
            <tr>
              <th>Execution ID</th>
              <th>Workflow</th>
              <th>Ver.</th>
              <th>Status</th>
              <th>Triggered By</th>
              <th>Start Time</th>
              <th>End Time</th>
              <th>Duration</th>
              <th>Logs</th>
            </tr>
          </thead>
          <tbody>
            {executions.map((ex) => (
              <React.Fragment key={ex.id}>
                <tr className={`audit-row row-${ex.status}`}>
                  {/* ID */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <code className="mono">{ex.id.slice(0, 8)}...</code>
                      <button className="btn-icon" onClick={() => handleCopyId(ex.id)} style={{ padding: 3 }}>
                        <Copy size={11} />
                      </button>
                    </div>
                  </td>
                  {/* Workflow */}
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{ex.workflow_name}</td>
                  {/* Version */}
                  <td><span className="badge badge-pending">v{ex.workflow_version}</span></td>
                  {/* Status */}
                  <td><StatusBadge status={ex.status} /></td>
                  {/* Triggered by */}
                  <td><span className="mono">{ex.triggered_by || 'system'}</span></td>
                  {/* Start */}
                  <td><span className="mono" style={{ fontSize: 12 }}>{formatDate(ex.started_at)}</span></td>
                  {/* End */}
                  <td><span className="mono" style={{ fontSize: 12 }}>{formatDate(ex.ended_at)}</span></td>
                  {/* Duration */}
                  <td><span className="mono">{getDuration(ex.started_at, ex.ended_at)}</span></td>
                  {/* View logs */}
                  <td>
                    <button
                      className="btn-ghost"
                      onClick={() => setOpenRow(openRow === ex.id ? null : ex.id)}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                    >
                      {openRow === ex.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      Logs
                    </button>
                  </td>
                </tr>

                {/* Accordion log row */}
                {openRow === ex.id && (
                  <tr>
                    <td colSpan={9} style={{ padding: '0 16px 16px', background: 'rgba(124,58,237,0.03)' }}>
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <LogAccordion logs={ex.logs} />
                      </motion.div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {start}–{end} of {total} executions</span>
          <div className="pagination-controls">
            <button className="btn-ghost" onClick={() => onPageChange(page - 1)} disabled={page <= 1} style={{ padding: '6px 10px' }}>
              <ChevronLeft size={14} /> Prev
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => (
              <button key={i + 1} className={`page-pill ${i + 1 === page ? 'active' : ''}`} onClick={() => onPageChange(i + 1)}>
                {i + 1}
              </button>
            ))}
            <button className="btn-ghost" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} style={{ padding: '6px 10px' }}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLog;
