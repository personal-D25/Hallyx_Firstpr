import { create } from 'zustand';

const useStore = create((set) => ({
  // State
  workflows:         [],
  selectedWorkflow:  null,
  currentExecution:  null,
  auditLogs:         [],
  loading: {
    workflows:  false,
    execution:  false,
    audit:      false,
  },
  error: null,

  // Actions
  setWorkflows:        (workflows)        => set({ workflows }),
  setSelectedWorkflow: (selectedWorkflow) => set({ selectedWorkflow }),
  setCurrentExecution: (currentExecution) => set({ currentExecution }),
  setAuditLogs:        (auditLogs)        => set({ auditLogs }),
  setLoading:          (key, value)       => set((state) => ({
    loading: { ...state.loading, [key]: value },
  })),
  setError: (error) => set({ error }),
  resetError: ()    => set({ error: null }),
}));

export default useStore;
