import { CRONOGRAMA } from '@/shared/utils/constans.jsx';
import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

export async function obtenerMiCronograma() {
  try {
    const { data } = await apiClient.get(`${CRONOGRAMA}/me`);
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}
