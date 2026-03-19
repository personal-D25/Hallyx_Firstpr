import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title       = 'Confirm Action',
  message     = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText  = 'Cancel',
  variant     = 'danger',
  isLoading   = false,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Centering wrapper — kept separate from motion so transforms don't fight */}
          <div
            style={{
              position:        'fixed',
              inset:           0,
              zIndex:          300,
              display:         'flex',
              alignItems:      'center',
              justifyContent:  'center',
              padding:         '16px',
              pointerEvents:   'none',   /* clicks fall through to backdrop */
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1,    y: 0  }}
              exit={{    opacity: 0, scale: 0.92, y: 24 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              style={{
                width:        '100%',
                maxWidth:     440,
                pointerEvents: 'auto',   /* re-enable clicks inside modal */
              }}
            >
              <div
                className="glass-panel"
                style={{ padding: 28, overflowY: 'auto', maxHeight: 'calc(100vh - 48px)' }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width:        40,
                      height:       40,
                      borderRadius: 12,
                      background:   variant === 'danger' ? 'rgba(239,68,68,0.15)' : 'rgba(124,58,237,0.15)',
                      display:      'flex',
                      alignItems:   'center',
                      justifyContent: 'center',
                      border:       `1px solid ${variant === 'danger' ? 'rgba(239,68,68,0.3)' : 'rgba(124,58,237,0.3)'}`,
                      flexShrink:   0,
                    }}>
                      <AlertTriangle size={18} color={variant === 'danger' ? '#FCA5A5' : '#A78BFA'} />
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {title}
                    </h3>
                  </div>
                  <button
                    className="btn-icon"
                    onClick={onClose}
                    style={{ flexShrink: 0, marginLeft: 8 }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Message */}
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 28 }}>
                  {message}
                </p>

                {/* Actions — always visible at the bottom */}
                <div style={{
                  display:        'flex',
                  gap:            10,
                  justifyContent: 'flex-end',
                  paddingTop:     4,
                  borderTop:      '1px solid rgba(255,255,255,0.06)',
                  marginTop:      4,
                }}>
                  <button
                    className="btn-ghost"
                    onClick={onClose}
                    disabled={isLoading}
                    style={{ minWidth: 88 }}
                  >
                    {cancelText}
                  </button>
                  <button
                    className={variant === 'danger' ? 'btn-danger' : 'btn-primary'}
                    onClick={onConfirm}
                    disabled={isLoading}
                    style={{ minWidth: 88, justifyContent: 'center' }}
                  >
                    {isLoading ? (
                      <>
                        <span className="spinner" style={{ width: 14, height: 14 }} />
                        Processing…
                      </>
                    ) : confirmText}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ConfirmModal;
