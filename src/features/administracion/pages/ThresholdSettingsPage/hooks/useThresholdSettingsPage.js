import { useEffect, useRef, useState } from 'react';

import { actualizarUmbral } from '../../../api/configuracion/actualizarUmbral.js';
import { listarUmbrales } from '../../../api/configuracion/listarUmbrales.js';
import {
  buildUpdateBody,
  classifyLoadError,
  classifySaveError,
  interpretThresholds,
  interpretUpdate,
  invalidLoadResponse,
  invalidSaveResponse,
  isDraftDirty,
  mergeThresholdEntries,
  needsReload,
  toDraft,
  updateDraft,
  validateDraft,
  validateJustification,
} from '../../../services/thresholdSettings.js';
import {
  THRESHOLD_BY_TYPE,
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_SAVE_RESULT as R,
} from '../../../types/thresholdSettings.js';

// Fuente real (HTTP); las pruebas inyectan otra con la misma firma.
const DEFAULT_SOURCE = Object.freeze({
  listThresholds: listarUmbrales,
  updateThreshold: actualizarUmbral,
});

const LOADING = Object.freeze({ status: L.LOADING, error: null });
const READY = Object.freeze({ status: L.READY, error: null });
const NO_ERRORS = Object.freeze({});

const savedFeedback = (result) => Object.freeze({ result, message: '', needsReload: false });

/*
 * Configuración global de los 13 parámetros de seguimiento (RF-79,
 * RF-136). Cada cambio afecta a todos los participantes, así que:
 *
 * - Solo se escribe con «Guardar cambio» de UN parámetro; escribir en
 *   un campo nunca envía nada. Una sola escritura a la vez, sin
 *   reintentos automáticos: el PATCH no se repite nunca solo.
 * - `valor_anterior_esperado` es la copia del GET guardada en
 *   `original`; editar el borrador no la cambia. Si otra sesión cambió
 *   el valor, el backend responde 409 y el parámetro queda bloqueado
 *   hasta que el usuario pulse «Recargar».
 * - Tras un error de red, un 5xx o una respuesta ilegible no se sabe si
 *   el cambio se aplicó: también se exige recargar antes de guardar.
 * - Un cambio aplicado actualiza la referencia y recarga una vez la
 *   lista (fecha de actualización vigente). Sin precarga ni sondeo.
 * - El GET se lanza en un temporizador que la limpieza cancela: el
 *   doble montaje de React StrictMode no duplica la consulta.
 * - Los valores solo viven en memoria: ni almacenamiento ni URL.
 */
export function useThresholdSettingsPage({ source = DEFAULT_SOURCE } = {}) {
  const [entries, setEntries] = useState(null);
  const [load, setLoad] = useState(LOADING);
  const [request, setRequest] = useState(0);
  const [savingType, setSavingType] = useState(null);
  // Bloqueo síncrono: un doble clic no alcanza a ver el estado nuevo.
  const savingRef = useRef(false);
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function run() {
      try {
        const data = await source.listThresholds({ signal: controller.signal });
        if (controller.signal.aborted) return;

        const interpreted = interpretThresholds(data);
        if (!interpreted.ok) {
          setLoad({ status: L.INVALID_RESPONSE, error: invalidLoadResponse() });
          return;
        }

        setEntries((previous) => mergeThresholdEntries(previous, interpreted.items));
        setLoad(READY);
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyLoadError(error);
        // Sin sesión o sin permiso no queda ningún valor a la vista.
        if (failure.status === L.DENIED || failure.status === L.UNAUTHENTICATED) setEntries(null);
        setLoad({ status: failure.status, error: failure });
      }
    }

    const timer = setTimeout(() => void run(), 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, source]);

  const isLoading = load.status === L.LOADING;

  function requestReload() {
    setLoad(LOADING);
    setRequest((value) => value + 1);
  }

  function patchEntry(type, change) {
    setEntries((previous) =>
      previous && previous.map((entry) => (entry.type === type ? Object.freeze({ ...entry, ...change(entry) }) : entry)),
    );
  }

  // Editar quita el aviso anterior, salvo el que exige recargar.
  const keepBlocking = (entry) => (needsReload(entry) ? entry.feedback : null);

  function changeDraft(type, field, text) {
    const parameter = THRESHOLD_BY_TYPE[type];
    if (!parameter) return;
    patchEntry(type, (entry) => ({
      draft: updateDraft(parameter, entry.draft, field, text),
      feedback: keepBlocking(entry),
    }));
  }

  function changeJustification(type, text) {
    patchEntry(type, (entry) => ({ justification: text, feedback: keepBlocking(entry) }));
  }

  // Descarta los cambios sin guardar de un parámetro; no hace peticiones.
  function reset(type) {
    const parameter = THRESHOLD_BY_TYPE[type];
    if (!parameter) return;
    patchEntry(type, (entry) => ({
      draft: toDraft(parameter, entry.original),
      justification: '',
      attempted: false,
      feedback: keepBlocking(entry),
    }));
  }

  function reload() {
    if (isLoading || savingRef.current) return;
    requestReload();
  }

  async function save(type) {
    if (savingRef.current || isLoading || !entries) return;

    const entry = entries.find((candidate) => candidate.type === type);
    if (!entry || needsReload(entry)) return;

    const parameter = THRESHOLD_BY_TYPE[type];
    const validation = validateDraft(parameter, entry.draft, entry.original);
    const justification = validateJustification(entry.justification);

    if (!validation.ok || !justification.ok) {
      patchEntry(type, () => ({ attempted: true, feedback: null }));
      return;
    }
    if (!isDraftDirty(entry)) return;

    savingRef.current = true;
    setSavingType(type);
    patchEntry(type, () => ({ attempted: false, feedback: null }));

    let applied = false;

    try {
      const data = await source.updateThreshold(
        type,
        buildUpdateBody(validation.value, entry.original, justification.value),
      );
      const outcome = interpretUpdate(data, type);

      if (!outcome.ok) {
        patchEntry(type, () => ({ feedback: invalidSaveResponse() }));
      } else {
        applied = outcome.applied;
        patchEntry(type, () => ({
          original: outcome.current,
          unit: outcome.unit,
          draft: toDraft(parameter, outcome.current),
          justification: '',
          attempted: false,
          feedback: savedFeedback(outcome.applied ? R.APPLIED : R.UNCHANGED),
        }));
      }
    } catch (error) {
      const failure = classifySaveError(error);

      if (failure.result === R.UNAUTHENTICATED) {
        setEntries(null);
        setLoad({ status: L.UNAUTHENTICATED, error: null });
      } else {
        patchEntry(type, () => ({ feedback: failure }));
      }
    } finally {
      savingRef.current = false;
      setSavingType(null);
    }

    // Una sola lectura para traer la fecha de actualización vigente.
    if (applied) requestReload();
  }

  const items = (entries ?? []).map((entry) => {
    const parameter = THRESHOLD_BY_TYPE[entry.type];
    const validation = validateDraft(parameter, entry.draft, entry.original);
    const justification = validateJustification(entry.justification);

    return {
      ...entry,
      parameter,
      dirty: isDraftDirty(entry),
      blocked: needsReload(entry),
      errors: entry.attempted && !validation.ok ? validation.errors : NO_ERRORS,
      justificationError: justification.ok ? '' : justification.error,
    };
  });

  return {
    status: load.status,
    error: load.error,
    isLoading,
    items,
    hasEntries: items.length > 0,
    savingType,
    isBusy: isLoading || savingType !== null,
    headingRef,
    reload,
    changeDraft,
    changeJustification,
    reset,
    save,
  };
}
