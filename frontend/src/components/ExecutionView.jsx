import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, CheckCircle2, XCircle } from 'lucide-react';
import StatusBadge from './ui/StatusBadge';
import StepTypeBadge from './ui/StepTypeBadge';

// ── Particle burst effect ──────────────────────────────────────────────
const ParticleBurst = ({ x, y }) => {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    dx: (Math.random() - 0.5) * 120,
    dy: (Math.random() - 0.5) * 120,
  }));

  return (
    <div style={{ position: 'absolute', top: y, left: x, pointerEvents: 'none', zIndex: 50 }}>
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position:   'absolute',
            width:       4,
            height:      4,
            borderRadius: '50%',
            background: '#10B981',
            '--dx':     `${p.dx}px`,
            '--dy':     `${p.dy}px`,
            animation:  'particleBurst 0.6s ease-out forwards',
          }}
        />
      ))}
    </div>
  );
};

// ── Individual step node in timeline ──────────────────────────────────
const StepNode = ({ step, logEntry, status, isLast }) => {
  const [expanded, setExpanded] = useState(false);
  const nodeRef                 = useRef(null);
  const [burst,   setBurst]     = useState(false);
  const [burstPos,setBurstPos]  = useState({ x: 0, y: 0 });

  const prevStatus = React.useRef(null);
  React.useEffect(() => {
    if (prevStatus.current !== 'completed' && status === 'completed' && nodeRef.current) {
      const rect = nodeRef.current.getBoundingClientRect();
      setBurstPos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      setBurst(true);
      setTimeout(() => setBurst(false), 700);
    }
    prevStatus.current = status;
  }, [status]);

  const nodeColor = {
    completed:   '#10B981',
    in_progress: '#7C3AED',
    pending:     'rgba(255,255,255,0.15)',
    failed:      '#EF4444',
  }[status] || 'rgba(255,255,255,0.15)';

  return (
    <div style={{ display: 'flex', gap: 16, position: 'relative' }}>
      {/* Left: node + line */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
        {/* Node circle */}
        <div
          ref={nodeRef}
          style={{
            width:      36,
            height:     36,
            borderRadius: '50%',
            border:     `2px solid ${nodeColor}`,
            background: status === 'completed' ? nodeColor : status === 'in_progress' ? 'rgba(124,58,237,0.2)' : 'rgba(255,255,255,0.04)',
            display:    'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow:  status === 'in_progress' ? '0 0 0 0 rgba(124,58,237,0.5)' : 'none',
            animation:  status === 'in_progress' ? 'pulse-glow 2s ease-in-out infinite' : 'none',
            position:   'relative',
            zIndex:     2,
            transition: 'all 0.4s ease',
          }}
        >
          {status === 'completed' && (
            <svg width="14" height="14" viewBox="0 0 14 14">
              <polyline
                points="2,7 6,11 12,3"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="20"
                strokeDashoffset="20"
                style={{ animation: 'drawCheck 0.4s ease forwards' }}
              />
            </svg>
          )}
          {status === 'failed' && (
            <XCircle size={16} color="#fff" />
          )}
        </div>

        {/* Connecting line */}
        {!isLast && (
          <div style={{ width: 2, flex: 1, minHeight: 32, position: 'relative', overflow: 'hidden', background: 'rgba(255,255,255,0.08)', borderRadius: 2 }}>
            {status === 'completed' && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: '100%' }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                style={{
                  position: 'absolute',
                  top:      0, left: 0, right: 0,
                  background: 'linear-gradient(to bottom, #10B981, rgba(16,185,129,0.4))',
                }}
              />
            )}
          </div>
        )}
      </div>

      {/* Right: step info */}
      <div style={{ flex: 1, paddingBottom: isLast ? 0 : 24 }}>
        <div
          style={{
            padding:      '12px 16px',
            borderRadius: 10,
            background:   'rgba(255,255,255,0.03)',
            border:       '1px solid rgba(255,255,255,0.06)',
            cursor:       logEntry ? 'pointer' : 'default',
            marginBottom: 8,
            transition:   'background 0.2s',
          }}
          onClick={() => logEntry && setExpanded(e => !e)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{step.name}</span>
              <StepTypeBadge type={step.step_type} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {logEntry && <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{logEntry.duration_ms}ms</span>}
              {logEntry && (expanded ? <ChevronUp size={14} color="var(--text-muted)" /> : <ChevronDown size={14} color="var(--text-muted)" />)}
            </div>
          </div>
        </div>

        {/* Log entry details */}
        <AnimatePresence>
          {expanded && logEntry && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              style={{ overflow: 'hidden' }}
            >
              <div style={{ padding: '12px 16px', animation: 'fadeSlideRight 0.3s ease', background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.05)', marginBottom: 8 }}>
                {/* Evaluated rules */}
                {logEntry.evaluated_rules?.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>Evaluated Rules</p>
                    {logEntry.evaluated_rules.map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        {r.result
                          ? <CheckCircle2 size={13} color="#10B981" />
                          : <XCircle size={13} color="#EF4444" />
                        }
                        <code style={{ flex: 1, fontSize: 11, fontFamily: 'var(--font-mono)', color: r.result ? '#6EE7B7' : 'var(--text-muted)' }}>
                          {r.condition}
                        </code>
                        <span className={`badge ${r.result ? 'badge-completed' : 'badge-failed'}`} style={{ fontSize: 10, padding: '1px 6px' }}>
                          {r.result ? 'true' : 'false'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Selected next */}
                {logEntry.selected_next_step && (
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Next: </span>
                    <span style={{ fontSize: 12, color: '#A78BFA', fontWeight: 600 }}>{logEntry.selected_next_step}</span>
                  </div>
                )}

                {/* Error */}
                {logEntry.error_message && (
                  <div style={{ padding: '8px 12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8 }}>
                    <span style={{ fontSize: 12, color: '#FCA5A5' }}>{logEntry.error_message}</span>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Particle burst */}
      {burst && <ParticleBurst x={burstPos.x} y={burstPos.y} />}
    </div>
  );
};

// ── Main ExecutionView ─────────────────────────────────────────────────
const ExecutionView = ({ execution, steps }) => {
  if (!execution) return null;

  const getStepStatus = (step) => {
    const logs = execution.logs || [];
    const log = logs.find(l => l.step_id === step.id);
    if (log) return log.status === 'failed' ? 'failed' : 'completed';
    if (execution.current_step_id === step.id && execution.status === 'in_progress') return 'in_progress';
    return 'pending';
  };

  const statusBanners = {
    completed: { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', color: '#6EE7B7', text: '✓ Workflow completed successfully' },
    failed:    { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.3)',  color: '#FCA5A5', text: '✗ Workflow failed' },
    canceled:  { bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.3)', color: '#9CA3AF', text: '⊘ Execution canceled' },
  };
  const banner = statusBanners[execution.status];

  return (
    <div>
      {/* Execution header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Execution ID</p>
          <code style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: '#A78BFA' }}>
            {execution.id?.slice(0, 16)}...
          </code>
        </div>
        <StatusBadge status={execution.status} />
      </div>

      {/* Final banner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              padding:      '12px 16px',
              borderRadius: 10,
              background:   banner.bg,
              border:       `1px solid ${banner.border}`,
              color:        banner.color,
              fontWeight:   600,
              fontSize:     14,
              marginBottom: 24,
            }}
          >
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Timeline */}
      <div>
        {steps.map((step, i) => (
          <StepNode
            key={step.id}
            step={step}
            logEntry={(execution.logs || []).find(l => l.step_id === step.id)}
            status={getStepStatus(step)}
            isLast={i === steps.length - 1}
          />
        ))}
      </div>
    </div>
  );
};

export default ExecutionView;
