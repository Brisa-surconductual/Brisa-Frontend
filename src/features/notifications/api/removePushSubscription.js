import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICACIONES } from './notificationsUrl.js';

// Baja de la suscripción: permiso revocado o cierre de sesión.
export const removePushSubscription = async (endpoint, { signal } = {}) => {
  try {
    await apiClient.post(
      `${NOTIFICACIONES}/suscripciones/baja`,
      { endpoint },
      { signal },
    );
  } catch (error) {
    throw toApiError(error);
  }
};
