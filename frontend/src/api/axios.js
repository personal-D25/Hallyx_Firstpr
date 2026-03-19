import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL:         import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor
api.interceptors.request.use((config) => {
  if (import.meta.env.DEV) {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.data || '');
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Request failed';
    if (!error.config?.silent) {
      toast.error(message, {
        style: {
          background: 'rgba(20,20,40,0.95)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(16px)',
        },
      });
    }
    return Promise.reject(error);
  }
);

// ── Workflow API ───────────────────────────────────────────────────────
export const getWorkflows   = (params)       => api.get('/workflows', { params });
export const getWorkflow    = (id)           => api.get(`/workflows/${id}`);
export const createWorkflow = (data)         => api.post('/workflows', data);
export const updateWorkflow = (id, data)     => api.put(`/workflows/${id}`, data);
export const deleteWorkflow = (id)           => api.delete(`/workflows/${id}`);

// ── Step API ───────────────────────────────────────────────────────────
export const getSteps    = (workflowId)        => api.get(`/workflows/${workflowId}/steps`);
export const createStep  = (workflowId, data)  => api.post(`/workflows/${workflowId}/steps`, data);
export const updateStep  = (id, data)          => api.put(`/steps/${id}`, data);
export const deleteStep  = (id)                => api.delete(`/steps/${id}`);

// ── Rule API ───────────────────────────────────────────────────────────
export const getRules    = (stepId)            => api.get(`/steps/${stepId}/rules`);
export const createRule  = (stepId, data)      => api.post(`/steps/${stepId}/rules`, data);
export const updateRule  = (id, data)          => api.put(`/rules/${id}`, data);
export const deleteRule  = (id)                => api.delete(`/rules/${id}`);

// ── Execution API ──────────────────────────────────────────────────────
export const executeWorkflow = (id, data)   => api.post(`/workflows/${id}/execute`, data);
export const getExecution    = (id)         => api.get(`/executions/${id}`, { silent: true });
export const getExecutions   = (params)     => api.get('/executions', { params });
export const cancelExecution = (id)         => api.post(`/executions/${id}/cancel`);
export const retryExecution  = (id)         => api.post(`/executions/${id}/retry`);

// ── Health check ───────────────────────────────────────────────────────
export const checkHealth = () =>
  api.get('/workflows', { params: { limit: 1 }, silent: true }).then(() => true).catch(() => false);

export default api;
