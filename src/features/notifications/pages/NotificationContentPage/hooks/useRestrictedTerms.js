import { useEffect, useState } from 'react';

import { getRestrictedTerms } from '../../../api/getRestrictedTerms.js';
import { saveRestrictedTerms } from '../../../api/saveRestrictedTerms.js';
import { parseTerms } from '../../../services/notificationMessages.js';

export function useRestrictedTerms() {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({
    value: '',
    isLoading: true,
    loadError: null,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [affected, setAffected] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    getRestrictedTerms({ signal: controller.signal }).then(
      ({ terms }) => {
        if (controller.signal.aborted) return;
        setState({
          value: terms.join('\n'),
          isLoading: false,
          loadError: null,
        });
      },
      (loadError) => {
        if (controller.signal.aborted) return;
        setState({ value: '', isLoading: false, loadError });
      },
    );

    return () => controller.abort();
  }, [run]);

  const onChange = (value) => {
    setState((current) => ({ ...current, value }));
    setAffected(null);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setAffected(null);
    try {
      const result = await saveRestrictedTerms(parseTerms(state.value));

      setState((current) => ({ ...current, value: result.terms.join('\n') }));
      setAffected(result.affected);
    } catch (failure) {
      setError(failure);
    } finally {
      setSaving(false);
    }
  };

  const retry = () => {
    setState({ value: '', isLoading: true, loadError: null });
    setRun((current) => current + 1);
  };

  // Un mensaje editado o desactivado deja de estar pendiente de revisión.
  const dismiss = (id) =>
    setAffected(
      (current) => current?.filter((message) => message.id !== id) ?? null,
    );

  return { ...state, saving, error, affected, onChange, save, retry, dismiss };
}
