import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICACIONES } from './notificationsUrl.js';

// ¿El servidor sigue teniendo registrada la suscripción de este dispositivo?
export const checkPushSubscription = async (endpoint, { signal } = {}) => {
  try {
    const { data } = await apiClient.post(
      `${NOTIFICACIONES}/suscripciones/verificar`,
      { endpoint },
      { signal },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
