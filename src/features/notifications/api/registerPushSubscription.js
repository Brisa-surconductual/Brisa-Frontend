import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICACIONES } from './notificationsUrl.js';

// Registra o renueva la suscripción de este dispositivo. El backend la
// asocia al usuario de la sesión; nunca se envía `id_usuario`.
export const registerPushSubscription = async (body, { signal } = {}) => {
  try {
    const { data } = await apiClient.post(
      `${NOTIFICACIONES}/suscripciones`,
      body,
      { signal },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
