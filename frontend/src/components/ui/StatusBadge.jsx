import React from 'react';

const STATUS_CONFIG = {
  completed:   { label: 'Completed',   className: 'badge badge-completed' },
  failed:      { label: 'Failed',      className: 'badge badge-failed' },
  in_progress: { label: 'In Progress', className: 'badge badge-in_progress' },
  pending:     { label: 'Pending',     className: 'badge badge-pending' },
  canceled:    { label: 'Canceled',    className: 'badge badge-canceled' },
  active:      { label: 'Active',      className: 'badge badge-active' },
  inactive:    { label: 'Inactive',    className: 'badge badge-inactive' },
};

const StatusDot = ({ status }) => {
  const dotColors = {
    completed:   '#10B981',
    failed:      '#EF4444',
    in_progress: '#F59E0B',
    pending:     'rgba(255,255,255,0.4)',
    canceled:    '#6B7280',
    active:      '#10B981',
    inactive:    '#6B7280',
  };
  return (
    <span style={{
      width: 6, height: 6,
      borderRadius: '50%',
      background: dotColors[status] || '#6B7280',
      display: 'inline-block',
      animation: status === 'in_progress' ? 'pulse-glow 2s ease-in-out infinite' : 'none',
      boxShadow: status === 'in_progress' ? `0 0 6px ${dotColors[status]}` : 'none',
    }} />
  );
};

const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status] || { label: status || 'Unknown', className: 'badge badge-pending' };
  return (
    <span className={config.className}>
      <StatusDot status={status} />
      {config.label}
    </span>
  );
};

export default StatusBadge;
