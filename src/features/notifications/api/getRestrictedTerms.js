import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const getRestrictedTerms = async ({ signal } = {}) => {
  try {
    const { data } = await apiClient.get(
      `${ADMIN_NOTIFICATIONS}/terminos-restringidos`,
      { signal },
    );

    return { terms: data.terminos, updatedAt: data.fecha_actualizacion };
  } catch (error) {
    throw toApiError(error);
  }
};
