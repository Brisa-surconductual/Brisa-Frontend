import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { toMessagePayload } from '../services/notificationMessages.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const updateNotificationMessage = async (id, values) => {
  try {
    await apiClient.patch(
      `${ADMIN_NOTIFICATIONS}/mensajes/${encodeURIComponent(id)}`,
      toMessagePayload(values),
    );
  } catch (error) {
    throw toApiError(error);
  }
};
