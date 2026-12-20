import { apiClient } from '../../../shared/utils/apiClient.jsx';
import { toApiError } from '../../../shared/utils/apiError.js';
import { USUARIOS } from '../../../shared/utils/constans.jsx';

export const verificarRegistro = async ({ email, captchaToken }) => {
  try {
    const { data } = await apiClient.post(`${USUARIOS}/registro/verificacion`, {
      correoElectronico: email.trim().toLowerCase(),
      ...(captchaToken ? { captchaToken } : {}),
    });
    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
