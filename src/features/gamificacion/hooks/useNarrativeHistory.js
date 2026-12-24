import { useEffect, useState } from 'react';

import {
  describeHistoryError,
  toHistoryEntry,
  toHistoryParams,
} from '../services/narrativeHistory.js';
import { NARRATIVE_PAGE_SIZE } from '../types/narrativeHistory.js';

const NO_FILTERS = Object.freeze({ type: '', from: '', to: '' });

/*
 * Estado de un historial narrativo. `fetchPage` debe ser una función de
 * módulo (estable): recibe { code, params, signal }.
 */
export function useNarrativeHistory(fetchPage, code = null) {
  const [query, setQuery] = useState({ filters: NO_FILTERS, pageIndex: 0, attempt: 0 });
  const [result, setResult] = useState({ query: null, page: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    const params = toHistoryParams(query.filters, query.pageIndex);

    fetchPage({ code, params, signal: controller.signal }).then(
      (page) => {
        if (!controller.signal.aborted) setResult({ query, page, error: null });
      },
      (error) => {
        if (!controller.signal.aborted) {
          setResult({ query, page: null, error: describeHistoryError(error) });
        }
      },
    );

    return () => controller.abort();
  }, [fetchPage, code, query]);

  // Mientras la respuesta no sea la de la consulta actual, se está cargando.
  const isLoading = result.query !== query;
  const page = isLoading ? null : result.page;
  const total = page?.total ?? 0;
  const offset = query.pageIndex * NARRATIVE_PAGE_SIZE;

  return {
    entries: page ? page.registros.map(toHistoryEntry) : [],
    total,
    isLoading,
    error: isLoading ? null : result.error,
    pageIndex: query.pageIndex,
    pageCount: Math.max(1, Math.ceil(total / NARRATIVE_PAGE_SIZE)),
    range: { from: offset + 1, to: offset + (page?.registros.length ?? 0) },
    apply: (filters) => setQuery({ filters, pageIndex: 0, attempt: 0 }),
    goTo: (pageIndex) => setQuery((current) => ({ ...current, pageIndex })),
    retry: () => setQuery((current) => ({ ...current, attempt: current.attempt + 1 })),
  };
}
