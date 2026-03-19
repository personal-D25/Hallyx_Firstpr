import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, XCircle, RefreshCw } from 'lucide-react';
import { getWorkflow, executeWorkflow, cancelExecution, retryExecution } from '../api/axios';
import ExecutionView from '../components/ExecutionView';
import StatusBadge from '../components/ui/StatusBadge';
import useExecution from '../hooks/useExecution';
import useStore from '../store/useStore';
import toast from 'react-hot-toast';

const ExecutionPage = () => {
  const { id }    = useParams();
  const navigate  = useNavigate();

  const [workflow,      setWorkflow]     = useState(null);
  const [loading,       setLoading]      = useState(true);
  const [formValues,    setFormValues]   = useState({});
  const [fieldErrors,   setFieldErrors]  = useState({});
  const [executionId,   setExecutionId]  = useState(null);
  const [submitting,    setSubmitting]   = useState(false);

  const setCurrentExecution = useStore(s => s.setCurrentExecution);
  const { execution }       = useExecution(executionId);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await getWorkflow(id);
        const wf  = res.data || res;
        setWorkflow(wf);
        // Pre-fill form with empty values
        const initial = {};
        Object.keys(wf.input_schema || {}).forEach(k => { initial[k] = ''; });
        setFormValues(initial);
      } catch {
        navigate('/workflows');
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => { setCurrentExecution(null); };
  }, [id, navigate, setCurrentExecution]);

  const validateForm = () => {
    if (!workflow?.input_schema) return true;
    const errs = {};
    Object.entries(workflow.input_schema).forEach(([field, def]) => {
      if (def.required && (formValues[field] === '' || formValues[field] === undefined)) {
        errs[field] = `${field} is required`;
      }
    });
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleExecute = async () => {
    if (!validateForm()) {
      // shake animation on empty fields handled via CSS
      Object.keys(fieldErrors).forEach(f => {
        const el = document.getElementById(`input-${f}`);
        if (el) { el.classList.add('error'); setTimeout(() => el.classList.remove('error'), 500); }
      });
      return;
    }
    setSubmitting(true);
    try {
      const res  = await executeWorkflow(id, { data: formValues, triggered_by: 'user' });
      const exId = (res.data || res).executionId;
      setExecutionId(exId);
      toast.success('Execution started!');
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!executionId) return;
    await cancelExecution(executionId);
    toast.success('Execution canceled');
  };

  const handleRetry = async () => {
    if (!executionId) return;
    await retryExecution(executionId);
    toast.success('Retrying execution...');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  const schema = workflow?.input_schema || {};

  return (
    <div className="page-wrapper">
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

        {/* LEFT PANEL — Input form */}
        <div style={{ width: '40%', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <button className="btn-ghost" onClick={() => navigate('/workflows')} style={{ marginBottom: 16 }}>
              <ArrowLeft size={14} /> Back
            </button>
            <h1 className="page-title" style={{ fontSize: 22 }}>Execute Workflow</h1>
            <p className="page-subtitle" style={{ marginTop: 4 }}>{workflow?.name}</p>
          </div>

          <div className="glass-panel" style={{ padding: 24 }}>
            <p className="section-title">Input Parameters</p>

            {Object.keys(schema).length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>This workflow requires no input parameters.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {Object.entries(schema).map(([field, def]) => (
                  <div key={field} className="form-group">
                    <label className="form-label">
                      {field}
                      {def.required && <span className="required"> *</span>}
                      <span style={{ marginLeft: 6, fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        ({def.type})
                      </span>
                    </label>

                    {def.allowed_values?.length > 0 ? (
                      <select
                        id={`input-${field}`}
                        className={`glass-input ${fieldErrors[field] ? 'error' : ''}`}
                        value={formValues[field] || ''}
                        onChange={(e) => { setFormValues(v => ({ ...v, [field]: e.target.value })); setFieldErrors(e => ({ ...e, [field]: '' })); }}
                      >
                        <option value="">Select {field}...</option>
                        {def.allowed_values.map(v => <option key={v} value={v}>{v}</option>)}
                      </select>
                    ) : (
                      <input
                        id={`input-${field}`}
                        type={def.type === 'number' ? 'number' : 'text'}
                        className={`glass-input ${fieldErrors[field] ? 'error' : ''}`}
                        placeholder={def.type === 'number' ? '0' : `Enter ${field}...`}
                        value={formValues[field] || ''}
                        onChange={(e) => { setFormValues(v => ({ ...v, [field]: e.target.value })); setFieldErrors(e => ({ ...e, [field]: '' })); }}
                      />
                    )}
                    {fieldErrors[field] && <span className="form-error">{fieldErrors[field]}</span>}
                  </div>
                ))}
              </div>
            )}

            {/* Execute button */}
            <button
              className="btn-primary"
              onClick={handleExecute}
              disabled={submitting || (execution && ['in_progress', 'pending'].includes(execution.status))}
              style={{ width: '100%', marginTop: 24, padding: '12px 20px' }}
            >
              {submitting ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Starting...</> : <><Play size={14} /> Start Execution</>}
            </button>

            {/* Execution ID display */}
            {executionId && (
              <p style={{ marginTop: 10, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', textAlign: 'center' }}>
                ID: {executionId}
              </p>
            )}

            {/* Cancel / Retry buttons */}
            {execution && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {['in_progress', 'pending'].includes(execution.status) && (
                  <button className="btn-ghost" onClick={handleCancel} style={{ flex: 1 }}>
                    <XCircle size={14} /> Cancel
                  </button>
                )}
                {execution.status === 'failed' && (
                  <button className="btn-ghost" onClick={handleRetry} style={{ flex: 1 }}>
                    <RefreshCw size={14} /> Retry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Glow divider */}
        <div className="glow-divider" />

        {/* RIGHT PANEL — Live tracker */}
        <div style={{ flex: 1 }}>
          <div style={{ paddingTop: 48 }}>
            <h2 className="page-title" style={{ fontSize: 22, marginBottom: 24 }}>
              {executionId ? 'Live Tracker' : 'Execution Preview'}
            </h2>

            {!executionId ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(workflow?.steps || []).map((step, i) => (
                  <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</span>
                    </div>
                    <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{step.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <ExecutionView execution={execution} steps={workflow?.steps || []} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExecutionPage;
