import { USUARIOS } from '../../../shared/utils/constans.jsx';
import { apiClient } from '../../../shared/utils/apiClient.jsx';
import { toApiError } from '../../../shared/utils/apiError.js';

export const solicitarRecuperacionContrasena = async ({ email, captchaToken }) => {
  try {
    const { data } = await apiClient.post(
      `${USUARIOS}/envio-codigo-recuperacion`,
      {
        correoElectronico: email.trim().toLowerCase(),
        ...(captchaToken ? { captchaToken } : {}),
      },
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const actualizarContrasena = async ({ email, code, password }) => {
  try {
    const { data } = await apiClient.post(
      `${USUARIOS}/actualizar-contrasena`,
      {
        correoElectronico: email.trim().toLowerCase(),
        codigo: code.trim(),
        nuevaContrasena: password,
      },
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
};
