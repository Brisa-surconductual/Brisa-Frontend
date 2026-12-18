import { useEffect, useRef, useState } from 'react';

import { getNotificationPreference } from '../api/getNotificationPreference.js';
import { updateNotificationPreference } from '../api/updateNotificationPreference.js';
import {
  canToggle,
  enabledAfterSave,
  needsDisableWarning,
  savedNotice,
  toPreference,
} from '../services/notificationPreference.js';

// Estado del interruptor de notificaciones de la cuenta (RF-96). El cambio se
// refleja al instante y vuelve atrás si el backend no lo confirma.
export function useNotificationPreference({ warnOnDisable = false } = {}) {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({
    enabled: null,
    isLoading: true,
    loadError: null,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const saveController = useRef(null);

  // Al salir de la pantalla se descarta el guardado en curso.
  useEffect(() => () => saveController.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();

    getNotificationPreference({ signal: controller.signal }).then(
      (data) => {
        if (controller.signal.aborted) return;
        setState({
          enabled: toPreference(data).enabled,
          isLoading: false,
          loadError: null,
        });
      },
      (loadError) => {
        if (controller.signal.aborted) return;
        setState({ enabled: null, isLoading: false, loadError });
      },
    );

    return () => controller.abort();
  }, [run]);

  const apply = async (nextEnabled) => {
    const previous = state.enabled;
    const controller = new AbortController();

    saveController.current = controller;
    setIsSaving(true);
    setSaveError(null);
    setNotice(null);
    setState((current) => ({ ...current, enabled: nextEnabled }));
    try {
      const data = await updateNotificationPreference(nextEnabled, {
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;
      setState((current) => ({
        ...current,
        enabled: enabledAfterSave({ previous, data, failed: false }),
      }));
      setNotice(savedNotice(nextEnabled, data?.canceladas ?? 0));
    } catch (error) {
      if (controller.signal.aborted) return;
      setState((current) => ({
        ...current,
        enabled: enabledAfterSave({ previous, failed: true }),
      }));
      setSaveError(error);
    } finally {
      if (!controller.signal.aborted) {
        setIsSaving(false);
        setConfirmOpen(false);
      }
    }
  };

  const toggle = () => {
    if (!canToggle({ enabled: state.enabled, isSaving })) return;

    const nextEnabled = !state.enabled;

    if (needsDisableWarning({ nextEnabled, warnOnDisable })) {
      setConfirmOpen(true);

      return;
    }

    void apply(nextEnabled);
  };

  return {
    enabled: state.enabled,
    isLoading: state.isLoading,
    loadError: state.loadError,
    isSaving,
    saveError,
    notice,
    confirmOpen,
    toggle,
    confirmDisable: () => apply(false),
    cancelDisable: () => setConfirmOpen(false),
    retryLoad: () => {
      setState({ enabled: null, isLoading: true, loadError: null });
      setRun((current) => current + 1);
    },
  };
}
