import { apiClient } from '@/shared/utils/apiClient.jsx';

import { toMessageError } from '../services/notificationMessages.js';

import { NOTIFICATION_SETTINGS } from './adminSettingsUrl.js';

export const getNotificationSettings = async ({ signal } = {}) => {
  try {
    const { data } = await apiClient.get(NOTIFICATION_SETTINGS, { signal });

    return data;
  } catch (error) {
    throw toMessageError(error);
  }
};
