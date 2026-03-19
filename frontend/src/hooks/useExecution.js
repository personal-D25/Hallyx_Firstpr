import { useEffect, useRef } from 'react';
import { getExecution } from '../api/axios';
import useStore from '../store/useStore';

const TERMINAL_STATUSES = ['completed', 'failed', 'canceled'];

/**
 * Polls for execution status every 1500ms.
 * Stops automatically when execution reaches a terminal state.
 * Cleans up interval on unmount.
 */
function useExecution(executionId) {
  const setCurrentExecution = useStore((s) => s.setCurrentExecution);
  const currentExecution    = useStore((s) => s.currentExecution);
  const intervalRef          = useRef(null);
  const isPollingRef         = useRef(false);

  useEffect(() => {
    if (!executionId) return;

    isPollingRef.current = true;

    const poll = async () => {
      try {
        const response = await getExecution(executionId);
        const execution = response?.data || response;
        setCurrentExecution(execution);

        if (TERMINAL_STATUSES.includes(execution?.status)) {
          clearInterval(intervalRef.current);
          isPollingRef.current = false;
        }
      } catch {
        // Silently ignore polling errors — already handled by axios interceptor
      }
    };

    // Immediately fetch
    poll();

    // Start polling
    intervalRef.current = setInterval(poll, 1500);

    return () => {
      clearInterval(intervalRef.current);
      isPollingRef.current = false;
    };
  }, [executionId, setCurrentExecution]);

  return {
    execution:  currentExecution,
    isPolling:  isPollingRef.current,
  };
}

export default useExecution;
