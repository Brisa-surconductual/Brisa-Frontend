import { useEffect, useState } from 'react';

import { getNotificationSettings } from '../../../api/getNotificationSettings.js';
import { updateNotificationSetting } from '../../../api/updateNotificationSetting.js';
import {
  savedNotice,
  settingsAfterFailedLoad,
} from '../../../services/notificationSettings.js';

const CHANGED_BY_OTHER =
  'Otra persona cambió este ajuste. Revisa el valor actual y vuelve a guardar.';

export function useNotificationSettings() {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({
    settings: null,
    isLoading: true,
    loadError: null,
  });
  const [savingTypes, setSavingTypes] = useState([]);
  const [errors, setErrors] = useState({});
  // `{ type, text }`: el aviso se muestra en el bloque que se guardó.
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    getNotificationSettings({ signal: controller.signal }).then(
      (settings) => {
        if (controller.signal.aborted) return;
        setState({ settings, isLoading: false, loadError: null });
      },
      (loadError) => {
        if (controller.signal.aborted) return;
        setState((current) => settingsAfterFailedLoad(current, loadError));
      },
    );

    return () => controller.abort();
  }, [run]);

  const save = async (type, value, reason) => {
    setSavingTypes((current) => [...current, type]);
    setErrors((current) => ({ ...current, [type]: null }));
    setNotice(null);
    try {
      const { value: saved, changed } = await updateNotificationSetting({
        type,
        value,
        expected: state.settings[type],
        reason,
      });

      setState((current) => ({
        ...current,
        settings: { ...current.settings, [type]: saved },
      }));
      setNotice({ type, text: savedNotice(changed) });
    } catch (error) {
      if (error.codigo === 'CONFIGURACION_MODIFICADA') {
        // Se trae el valor actual sin ocultar los demás bloques.
        setNotice({ type, text: CHANGED_BY_OTHER });
        setRun((current) => current + 1);
      } else {
        setErrors((current) => ({ ...current, [type]: error }));
      }
    } finally {
      setSavingTypes((current) => current.filter((saving) => saving !== type));
    }
  };

  const retry = () => {
    // Con datos en pantalla se reintenta sin ocultarlos.
    setState((current) => ({
      settings: current.settings,
      isLoading: !current.settings,
      loadError: null,
    }));
    setRun((current) => current + 1);
  };

  return { ...state, savingTypes, errors, notice, save, retry };
}
