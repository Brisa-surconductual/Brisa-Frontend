import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICATION_TRACEABILITY } from './adminNotificationsUrl.js';

// RF-165: totales de envíos de un periodo (YYYY-MM-DD, ambos días incluidos).
export const getNotificationTraceability = async ({ from, to, signal }) => {
  try {
    const { data } = await apiClient.get(NOTIFICATION_TRACEABILITY, {
      params: { fecha_inicio: from, fecha_fin: to },
      signal,
    });

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
