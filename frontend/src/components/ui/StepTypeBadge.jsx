import React from 'react';

/**
 * Step type badge with animated icon per type:
 *   task         → pulsing dot
 *   approval     → orbit ring
 *   notification → bell shake
 */
const StepTypeBadge = ({ type }) => {
  const config = {
    task: {
      label:     'Task',
      className: 'badge badge-task',
      icon: (
        <span style={{
          display: 'inline-block',
          width: 7, height: 7,
          borderRadius: '50%',
          background: '#A78BFA',
          animation: 'pulse-glow 1.5s ease-in-out infinite',
        }} />
      ),
    },
    approval: {
      label:     'Approval',
      className: 'badge badge-approval',
      icon: (
        <span style={{
          display: 'inline-block',
          width: 10, height: 10,
          position: 'relative',
        }}>
          <span style={{
            display: 'block',
            width: 10, height: 10,
            borderRadius: '50%',
            border: '1.5px solid #67E8F9',
            borderRightColor: 'transparent',
            animation: 'orbitRing 1s linear infinite',
          }} />
        </span>
      ),
    },
    notification: {
      label:     'Notification',
      className: 'badge badge-notification',
      icon: (
        <span style={{
          display: 'inline-block',
          fontSize: 10,
          animation: 'bellShake 3s ease-in-out infinite',
          transformOrigin: 'top center',
        }}>🔔</span>
      ),
    },
  };

  const cfg = config[type] || { label: type, className: 'badge badge-pending', icon: null };

  return (
    <span className={cfg.className}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
};

export default StepTypeBadge;
