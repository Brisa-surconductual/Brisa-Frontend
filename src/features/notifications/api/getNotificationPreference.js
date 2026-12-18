import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICACIONES } from './notificationsUrl.js';

// RF-96: la preferencia de la propia cuenta; el usuario sale de la sesión.
export const getNotificationPreference = async ({ signal } = {}) => {
  try {
    const { data } = await apiClient.get(`${NOTIFICACIONES}/preferencia`, {
      signal,
    });

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
