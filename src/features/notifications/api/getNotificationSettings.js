import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICATION_SETTINGS } from './adminSettingsUrl.js';

export const getNotificationSettings = async ({ signal } = {}) => {
  try {
    const { data } = await apiClient.get(NOTIFICATION_SETTINGS, { signal });

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
