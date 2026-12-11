import { apiClient } from '@/shared/utils/apiClient.jsx';

import { NOTIFICACIONES } from './notificationsUrl.js';

// ¿El servidor sigue teniendo registrada la suscripción de este dispositivo?
export const checkPushSubscription = async (endpoint, { signal } = {}) => {
  const { data } = await apiClient.post(
    `${NOTIFICACIONES}/suscripciones/verificar`,
    { endpoint },
    { signal },
  );

  return data;
};
