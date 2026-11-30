import { useEffect, useState } from 'react';

import { getParticipantAlertHistory } from '../../../data/trackingSource.js';
import { hasActiveSummaryMismatch } from '../../../services/alertHistory.js';
import { interpretAlertHistoryResponse } from '../../../services/alertHistoryResponse.js';
import { CURRENT_FRESHNESS, freshnessBlockingStatus, interpretFreshness } from '../../../services/dataFreshness.js';
import { classifyAlertHistoryError } from '../../../services/trackingErrors.js';
import {
  ALERT_HISTORY_OUTCOME,
  ALERT_HISTORY_PAGE_SIZE,
  ALERT_HISTORY_STATUS as HISTORY_STATUS,
} from '../../../types/participantTracking.js';

// Fuente actual; estable entre renders para no repetir la consulta.
const DEFAULT_SOURCE = Object.freeze({ getHistory: getParticipantAlertHistory });

const STATUS_BY_OUTCOME = Object.freeze({
  [ALERT_HISTORY_OUTCOME.OK]: HISTORY_STATUS.READY,
  [ALERT_HISTORY_OUTCOME.EMPTY]: HISTORY_STATUS.EMPTY,
  [ALERT_HISTORY_OUTCOME.MALFORMED]: HISTORY_STATUS.ERROR,
});

/*
 * Historial de alertas del participante (RF-129), solo consulta.
 *
 * `enabled` lo decide la ficha: solo se consulta cuando la ficha ya
 * confirmó acceso al participante (perfil disponible o sin perfil). Si
 * la ficha se deniega, falla o deja de estar lista, no se consulta y no
 * se expone ningún registro. Tiene su propio estado y su propio error:
 * un fallo del historial no oculta los indicadores de la ficha.
 *
 * `activeAlerts` (resumen de RF-128) solo sirve para detectar si difiere
 * de las alertas ACTIVA del historial; no se corrige ninguno. Solo se
 * compara cuando el historial cabe en una página.
 *
 * Pagina de 20 en 20. Un 204 con `offset > 0` (página fuera de rango)
 * vuelve una sola vez a la primera. `failure` conserva `status`, `codigo`
 * y `mensaje` del error para mostrar el texto del backend.
 */
export function useAlertHistory({ cohortId, code, enabled, activeAlerts = null, source = DEFAULT_SOURCE } = {}) {
  const [alerts, setAlerts] = useState(null);
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // RF-149: marca de modo degradado de la respuesta mostrada.
  const [freshness, setFreshness] = useState(CURRENT_FRESHNESS);
  // Estados nuevos al final: las pruebas simulan `useState` por posición.
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState(null);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;

    let active = true;
    const controller = new AbortController();

    async function load() {
      setIsLoading(true);
      setStatus(null);
      setAlerts(null);
      setFreshness(CURRENT_FRESHNESS);
      setPage(null);
      setFailure(null);

      try {
        const query = (from) => ({ offset: from, limit: ALERT_HISTORY_PAGE_SIZE });
        let response = await source.getHistory(cohortId, code, query(offset), { signal: controller.signal });

        // Página fuera de rango: un solo reintento en la primera.
        if (response === null && offset > 0) {
          if (!active) return;
          setOffset(0);
          response = await source.getHistory(cohortId, code, query(0), { signal: controller.signal });
        }

        const result = interpretAlertHistoryResponse(response);
        if (!active) return;

        // La marca solo cuenta tras autorizar y aislar la respuesta (RF-149).
        const visible = result.outcome === ALERT_HISTORY_OUTCOME.OK || result.outcome === ALERT_HISTORY_OUTCOME.EMPTY;
        const freshnessOf = visible && response ? interpretFreshness(response) : CURRENT_FRESHNESS;
        const blocked = freshnessBlockingStatus(freshnessOf);

        setAlerts(result.outcome === ALERT_HISTORY_OUTCOME.OK && !blocked ? result.alerts : null);
        setFreshness(blocked ? CURRENT_FRESHNESS : freshnessOf);
        setPage(blocked ? null : result.page ?? null);
        setStatus(blocked ?? STATUS_BY_OUTCOME[result.outcome] ?? HISTORY_STATUS.ERROR);
      } catch (error) {
        if (!active) return;

        setAlerts(null);
        setFreshness(CURRENT_FRESHNESS);
        setFailure({ status: error?.status ?? null, codigo: error?.codigo ?? null, mensaje: error?.mensaje ?? null });
        setStatus(classifyAlertHistoryError(error));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, code, cohortId, enabled, offset, source]);

  // Sin habilitar no se expone nada, aunque quede un resultado anterior.
  const visibleAlerts = enabled && status === HISTORY_STATUS.READY ? alerts : null;
  // Un historial vacío (204) también se compara: no tiene alertas activas.
  const fitsOnePage = page === null || page.total <= visibleAlerts?.length;
  const compared = enabled && status === HISTORY_STATUS.EMPTY ? [] : fitsOnePage ? visibleAlerts : null;

  return {
    alerts: visibleAlerts,
    status: enabled ? status : null,
    freshness: enabled ? freshness : CURRENT_FRESHNESS,
    isLoading: Boolean(enabled) && (isLoading || status === null),
    hasSummaryMismatch: hasActiveSummaryMismatch(activeAlerts, compared),
    page: enabled && status === HISTORY_STATUS.READY ? page : null,
    failure: enabled ? failure : null,
    goTo: (next) => setOffset(next),
    retry: () => setAttempt((value) => value + 1),
  };
}
