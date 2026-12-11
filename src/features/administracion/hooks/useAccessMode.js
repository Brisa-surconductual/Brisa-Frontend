import { useEffect, useState } from 'react';

import { changeAccessMode, getAccessMode } from '../api/accessModeApi.js';
import {
  accessModeErrorMessage,
  otherAccessMode,
} from '../services/accessMode.js';

const LOADING = Object.freeze({ status: 'loading' });

/*
 * Modalidad de acceso individual: consulta y cambio con confirmación. Tras
 * un intento de cambio, con éxito o no, se vuelve a leer del servidor.
 */
export function useAccessMode() {
  const [query, setQuery] = useState(LOADING);
  const [version, setVersion] = useState(0);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    getAccessMode().then(
      (accessMode) => active && setQuery({ status: 'ready', accessMode }),
      (error) => active && setQuery({ status: 'error', loadError: error }),
    );
    return () => {
      active = false;
    };
  }, [version]);

  const reload = () => setVersion((current) => current + 1);

  async function confirmChange() {
    const mode = target;
    setTarget(null);
    setSaving(true);
    try {
      const result = await changeAccessMode(mode);
      if (!result.ok) setSaveError(accessModeErrorMessage(result));
    } catch (error) {
      setSaveError(accessModeErrorMessage(error));
    } finally {
      setSaving(false);
      reload();
    }
  }

  return {
    ...query,
    target,
    saving,
    saveError,
    requestChange() {
      setSaveError('');
      setTarget(otherAccessMode(query.accessMode.mode));
    },
    cancelChange: () => setTarget(null),
    confirmChange,
    retry() {
      setQuery(LOADING);
      reload();
    },
  };
}
