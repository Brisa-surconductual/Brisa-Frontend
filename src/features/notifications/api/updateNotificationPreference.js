import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { NOTIFICACIONES } from './notificationsUrl.js';

// RF-96: `{ activas, actualizado_en, canceladas }`. Nunca se envía el usuario.
export const updateNotificationPreference = async (
  enabled,
  { signal } = {},
) => {
  try {
    const { data } = await apiClient.put(
      `${NOTIFICACIONES}/preferencia`,
      { activas: enabled },
      { signal },
    );

    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
