import { apiClient } from '@/shared/utils/apiClient.jsx';

import { toMessageError } from '../services/notificationMessages.js';

import { NOTIFICATION_SETTINGS } from './adminSettingsUrl.js';

// `expected` es el valor que se había visto: evita pisar un cambio ajeno.
export const updateNotificationSetting = async ({
  type,
  value,
  expected,
  reason,
}) => {
  const justification = reason?.trim();

  try {
    const { data } = await apiClient.put(`${NOTIFICATION_SETTINGS}/${type}`, {
      valor_nuevo: value,
      valor_anterior_esperado: expected,
      ...(justification ? { justificacion_cambio: justification } : {}),
    });

    return { value: data.valor_vigente, changed: data.cambio_aplicado };
  } catch (error) {
    throw toMessageError(error);
  }
};
