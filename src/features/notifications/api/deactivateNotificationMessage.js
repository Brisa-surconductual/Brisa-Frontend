import { apiClient } from '@/shared/utils/apiClient.jsx';

import { toMessageError } from '../services/notificationMessages.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const deactivateNotificationMessage = async (id) => {
  try {
    await apiClient.post(
      `${ADMIN_NOTIFICATIONS}/mensajes/${encodeURIComponent(id)}/inactivar`,
    );
  } catch (error) {
    throw toMessageError(error);
  }
};
