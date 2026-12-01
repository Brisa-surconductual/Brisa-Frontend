import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { registerAdministrativeBreak } from '../../../api/pausasAdministrativas/registerAdministartiveBreak.jsx';
import {
  allowedPauseStartRange,
  toPauseInstant,
} from '../../../services/assignedScheduleForPause.js';
import {
  DATE_ERRORS,
  SCHEDULE_STATE_ERRORS,
} from '../../../types/administrativePauseErrors.js';
import { useCreateAdministrativePauseForm } from './useCreateAdministrativePauseForm.js';
import { useParticipantAssignedSchedule } from './useParticipantAssignedSchedule.js';

const PAUSES_PATH = '/app/administrativo/cronograma/pausas';
const START_DATE_INPUT_ID = 'pauseStartDate';

function focusStartDate() {
  if (typeof document === 'undefined') return;
  document.getElementById(START_DATE_INPUT_ID)?.focus();
}

/*
 * Registro de una pausa administrativa (RF-22B). El rechazo del backend
 * llega normalizado (`toApiError`) y se decide por su `codigo`; el texto
 * visible es su `mensaje` tal cual (C-ERR-1, C-ERR-2).
 */
export function useCreateAdministrativePausePage({ scheduleSource } = {}) {
  const navigate = useNavigate();

  const [formError, setFormError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const { form, errors, handleChange, handleSubmit } =
    useCreateAdministrativePauseForm({ onValidSubmit: registerPause });

  const assignedSchedule = useParticipantAssignedSchedule(
    form.participantId,
    scheduleSource,
  );
  const startDateRange = allowedPauseStartRange(assignedSchedule.schedule);

  async function registerPause(formValues) {
    setFormError(null);
    setSuccessMessage('');

    try {
      await registerAdministrativeBreak(formValues.participantId, {
        fecha_inicio_pausa: toPauseInstant(formValues.startDate),
        fecha_fin_pausa: toPauseInstant(formValues.endDate),
        motivo_pausa: formValues.reason,
      });

      setSuccessMessage('¡Pausa administrativa registrada correctamente!');
      setTimeout(() => navigate(PAUSES_PATH), 1500);
    } catch (apiError) {
      setFormError(apiError);

      if (SCHEDULE_STATE_ERRORS.includes(apiError?.codigo)) {
        // El cronograma cambió desde que se consultó: se vuelve a pedir.
        assignedSchedule.reload();
      } else if (DATE_ERRORS.includes(apiError?.codigo)) {
        focusStartDate();
      }
    }
  }

  function handleFieldChange(event) {
    // Un rechazo previo deja de aplicar en cuanto cambian los datos.
    setFormError(null);
    handleChange(event);
  }

  return {
    form,
    errors,
    formError,
    successMessage,
    assignedSchedule,
    startDateRange,
    handleChange: handleFieldChange,
    handleSubmit: (event) => handleSubmit(event, { startDateRange }),
    handleRetrySchedule: assignedSchedule.reload,
    handleBack: () => navigate(PAUSES_PATH),
  };
}
