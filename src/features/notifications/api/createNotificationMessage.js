import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { toMessagePayload } from '../services/notificationMessages.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const createNotificationMessage = async (values) => {
  try {
    await apiClient.post(
      `${ADMIN_NOTIFICATIONS}/mensajes`,
      toMessagePayload(values),
    );
  } catch (error) {
    throw toApiError(error);
  }
};
