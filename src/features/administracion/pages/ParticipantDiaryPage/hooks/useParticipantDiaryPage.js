import { useEffect, useRef, useState } from 'react';

import { consultarDiarioParticipante } from '../../../api/participantDiary/consultarDiarioParticipante.js';
import { normalizeParticipantCode } from '../../../services/chatTraceabilityIds.js';
import {
  buildDiaryParams,
  classifyDiaryError,
  diaryPagination,
  hasActiveFilters,
  interpretParticipantDiary,
  responseFailure,
  sameFilters,
  validateDiaryFilters,
} from '../../../services/participantDiary.js';
import { DIARY_QUERY_STATUS as S, EMPTY_DIARY_FILTERS } from '../../../types/participantDiary.js';

// Fuente real (HTTP); las pruebas inyectan otra con la misma firma.
const DEFAULT_SOURCE = Object.freeze({ fetchDiary: consultarDiarioParticipante });

const NO_ERRORS = Object.freeze({});

const loading = Object.freeze({ status: S.LOADING, page: null, error: null });

const initialQuery = Object.freeze({ filters: EMPTY_DIARY_FILTERS, pageNumber: 1 });

/*
 * Consulta administrativa del diario de un participante (RF-48, RF-52).
 *
 * Cada GET válido registra una auditoría real en el backend, así que:
 * - Escribir en los filtros solo cambia el borrador: nunca consulta.
 * - Se consulta al montar, al aplicar o limpiar filtros, al cambiar de
 *   página y al reintentar; siempre por una acción explícita.
 * - La petición se lanza en un temporizador que la limpieza cancela: el
 *   doble montaje de React StrictMode en desarrollo no duplica la
 *   consulta (ni la auditoría), sin cachés.
 * - Sin precarga de páginas ni reintentos automáticos.
 *
 * Confidencialidad:
 * - Con un código que no es A7 no se consulta nada.
 * - Una consulta nueva borra de inmediato las entradas anteriores; un
 *   error tampoco deja ninguna visible.
 * - Las respuestas de una consulta ya sustituida (o tras desmontar) se
 *   ignoran; la página se vuelve a montar por cada participante.
 * - El contenido solo vive en memoria del componente: ni almacenamiento,
 *   ni URL, ni consola.
 */
export function useParticipantDiaryPage({ participantCode, source = DEFAULT_SOURCE } = {}) {
  const code = normalizeParticipantCode(participantCode);
  const [draft, setDraft] = useState(EMPTY_DIARY_FILTERS);
  const [draftErrors, setDraftErrors] = useState(NO_ERRORS);
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState(() =>
    code ? loading : Object.freeze({ status: S.INVALID_ROUTE, page: null, error: null }),
  );
  // Total del conjunto filtrado vigente: mantiene la paginación (deshabilitada)
  // mientras carga otra página de los mismos filtros. No es contenido.
  const [knownTotal, setKnownTotal] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!code) return undefined;

    const controller = new AbortController();
    const params = buildDiaryParams(query.filters, query.pageNumber);

    async function load() {
      try {
        const data = await source.fetchDiary(code, { params, signal: controller.signal });
        if (controller.signal.aborted) return;

        const interpreted = interpretParticipantDiary(data, {
          code,
          offset: params.offset,
          limit: params.limit,
        });

        if (interpreted.ok) {
          setResult({ status: S.READY, page: interpreted.page, error: null });
          setKnownTotal(interpreted.page.total);
        } else {
          setResult({ status: interpreted.status, page: null, error: responseFailure(interpreted.status) });
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        const failure = classifyDiaryError(error);
        setResult({ status: failure.status, page: null, error: failure });
      }
    }

    const timer = setTimeout(() => void load(), 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, code, query, source]);

  const isLoading = result.status === S.LOADING;

  // Nueva consulta: las entradas anteriores desaparecen en el mismo render.
  function request(nextQuery, { keepTotal }) {
    setResult(loading);
    if (!keepTotal) setKnownTotal(null);
    setQuery(nextQuery);
  }

  function changeDraft(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setDraftErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function applyFilters() {
    if (!code || isLoading) return;

    const validation = validateDiaryFilters(draft);

    if (!validation.ok) {
      setDraftErrors(validation.errors);
      return;
    }

    setDraft(validation.filters);
    setDraftErrors(NO_ERRORS);

    // Los mismos filtros ya mostrados en la primera página no se piden de nuevo.
    if (result.status === S.READY && query.pageNumber === 1 && sameFilters(query.filters, validation.filters)) {
      return;
    }

    request({ filters: validation.filters, pageNumber: 1 }, { keepTotal: false });
  }

  function clearFilters() {
    setDraft(EMPTY_DIARY_FILTERS);
    setDraftErrors(NO_ERRORS);

    if (!code || isLoading) return;
    if (!hasActiveFilters(query.filters) && query.pageNumber === 1) return;

    request(initialQuery, { keepTotal: false });
  }

  function goToPage(pageNumber) {
    if (!code || isLoading || result.status !== S.READY) return;

    const { pageCount } = diaryPagination(result.page);

    if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pageCount) return;
    if (pageNumber === query.pageNumber) return;

    request({ ...query, pageNumber }, { keepTotal: true });
  }

  function retry() {
    if (!code || isLoading) return;

    setResult(loading);
    setAttempt((value) => value + 1);
  }

  return {
    code,
    status: result.status,
    page: result.page,
    error: result.error,
    isLoading,
    draft,
    draftErrors,
    appliedFilters: query.filters,
    pageNumber: query.pageNumber,
    knownTotal,
    headingRef,
    changeDraft,
    applyFilters,
    clearFilters,
    goToPage,
    retry,
  };
}
