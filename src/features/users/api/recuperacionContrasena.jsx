import { USUARIOS } from '../../../shared/utils/constans.jsx';
import { apiClient } from '../../../shared/utils/apiClient.jsx';
import { toApiError } from '../../../shared/utils/apiError.js';

export const solicitarRecuperacionContrasena = async ({ email }) => {
  try {
    const { data } = await apiClient.post(
      `${USUARIOS}/envio-codigo-recuperacion`,
      { correoElectronico: email.trim().toLowerCase() },
    );
    return data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const actualizarContrasena = async ({ code, password }) => {
  const { data } = await apiClient.post(
    `${USUARIOS}/actualizar-contrasena`,
    {
      codigo: code.trim(),
      nuevaContrasena: password,
    },
  );

  return data;
};
