import { useEffect, useState } from 'react';

import { getNotificationTraceability } from '../api/getNotificationTraceability.js';
import {
  defaultRange,
  describeTraceability,
  validateRange,
} from '../services/notificationTraceability.js';

const LOADING = Object.freeze({ report: null, isLoading: true, error: null });

export function useNotificationTraceability() {
  const [form, setForm] = useState(defaultRange);
  // Periodo consultado: cambia solo al pulsar Consultar o Reintentar.
  const [query, setQuery] = useState(form);
  const [result, setResult] = useState(LOADING);
  const [rangeError, setRangeError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const load = () =>
      getNotificationTraceability({ ...query, signal: controller.signal })
        .then(describeTraceability)
        .then(
          (report) => {
            if (controller.signal.aborted) return;
            setResult({ report, isLoading: false, error: null });
          },
          (error) => {
            if (controller.signal.aborted) return;
            setResult({ report: null, isLoading: false, error });
          },
        );
    // La petición sale en un temporizador que la limpieza cancela: el doble
    // montaje de StrictMode no duplica la consulta ni su registro en la
    // bitácora.
    const timer = setTimeout(load, 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const consult = (range) => {
    setResult(LOADING);
    setQuery({ ...range });
  };

  const setDate = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const submit = (event) => {
    event.preventDefault();
    const message = validateRange(form);

    setRangeError(message);
    if (!message) consult(form);
  };

  const retry = () => consult(query);

  return { ...result, form, rangeError, setDate, submit, retry };
}
