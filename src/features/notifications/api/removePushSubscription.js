import { apiClient } from '@/shared/utils/apiClient.jsx';

import { NOTIFICACIONES } from './notificationsUrl.js';

// Baja de la suscripción: permiso revocado o cierre de sesión.
export const removePushSubscription = async (endpoint, { signal } = {}) => {
  await apiClient.post(
    `${NOTIFICACIONES}/suscripciones/baja`,
    { endpoint },
    { signal },
  );
};
