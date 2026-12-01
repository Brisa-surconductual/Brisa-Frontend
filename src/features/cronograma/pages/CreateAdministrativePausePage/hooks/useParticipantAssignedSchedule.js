import { useEffect, useState } from 'react';

import { obtenerCronogramaAsignado } from '../../../api/pausasAdministrativas/obtenerCronogramaAsignado.js';
import {
  INVALID_ASSIGNED_SCHEDULE_ERROR,
  InvalidAssignedScheduleResponse,
  readAssignedSchedule,
} from '../../../services/assignedScheduleForPause.js';
import { ASSIGNED_SCHEDULE_STATUS as S } from '../../../types/administrativePauseErrors.js';

/*
 * Cronograma asignado al participante elegido (RF-22B). Se consulta cada
 * vez que cambia el participante. Al cambiar de participante, la petición
 * anterior se cancela y su respuesta tardía se descarta: nunca pisa la del
 * participante actual. «Cargando» se deriva: hay participante pero todavía
 * no hay resultado para él.
 */
export function useParticipantAssignedSchedule(
  participantId,
  { fetchAssignedSchedule = obtenerCronogramaAsignado } = {},
) {
  const [result, setResult] = useState(null);
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    if (!participantId) return undefined;

    const controller = new AbortController();
    const settle = (fields) => {
      if (controller.signal.aborted) return;
      setResult({ participantId, requestKey, ...fields });
    };

    fetchAssignedSchedule(participantId, { signal: controller.signal })
      .then((data) =>
        settle({ schedule: readAssignedSchedule(data), error: null }),
      )
      .catch((error) =>
        settle({
          schedule: null,
          error:
            error instanceof InvalidAssignedScheduleResponse
              ? INVALID_ASSIGNED_SCHEDULE_ERROR
              : error,
        }),
      );

    return () => controller.abort();
  }, [participantId, requestKey, fetchAssignedSchedule]);

  // Vuelve a consultar: reintento o tras un rechazo que cambió el estado.
  const reload = () => setRequestKey((key) => key + 1);

  if (!participantId) {
    return { status: S.IDLE, schedule: null, error: null, reload };
  }

  const current =
    result?.participantId === participantId &&
    result?.requestKey === requestKey;

  if (!current) {
    return { status: S.LOADING, schedule: null, error: null, reload };
  }

  return result.error
    ? { status: S.ERROR, schedule: null, error: result.error, reload }
    : { status: S.READY, schedule: result.schedule, error: null, reload };
}
