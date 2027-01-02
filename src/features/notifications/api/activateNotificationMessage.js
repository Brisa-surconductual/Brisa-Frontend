import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const activateNotificationMessage = async (id) => {
  try {
    await apiClient.post(
      `${ADMIN_NOTIFICATIONS}/mensajes/${encodeURIComponent(id)}/activar`,
    );
  } catch (error) {
    throw toApiError(error);
  }
};
