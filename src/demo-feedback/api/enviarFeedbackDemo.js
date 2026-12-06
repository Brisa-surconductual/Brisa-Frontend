import { apiClient } from '@/shared/utils/apiClient.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

// TEMPORAL: POST /demo-feedback (solo existe en los entornos de demo).
export async function enviarFeedbackDemo(payload) {
  try {
    const response = await apiClient.post('/demo-feedback', payload);
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}
