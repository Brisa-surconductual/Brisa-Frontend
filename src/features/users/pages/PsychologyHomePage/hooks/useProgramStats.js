import { useEffect, useState } from 'react';
import { obtenerEstadisticasPrograma } from '@/features/users/api/obtenerEstadisticasPrograma.js';
import { getProgramStatsErrorText } from '@/features/users/services/programStatsErrors.js';

export function useProgramStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setStats(null);
      setError('');
      try {
        const result = await obtenerEstadisticasPrograma({
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setStats(result);
      } catch (failure) {
        if (controller.signal.aborted) return;
        setError(getProgramStatsErrorText(failure));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  return {
    stats,
    loading,
    error,
    retry: () => setAttempt((value) => value + 1),
  };
}
