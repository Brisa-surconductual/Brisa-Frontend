import { apiClient } from '@/shared/utils/apiClient.jsx';

import { toMessageError } from '../services/notificationMessages.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const saveRestrictedTerms = async (terms) => {
  try {
    const { data } = await apiClient.put(
      `${ADMIN_NOTIFICATIONS}/terminos-restringidos`,
      { terminos: terms },
    );

    return {
      terms: data.terminos,
      updatedAt: data.fecha_actualizacion,
      affected: (data.mensajes_activos_afectados ?? []).map((message) => ({
        id: message.id_mensaje,
        content: message.contenido_mensaje,
        terms: message.terminos_detectados,
        type: message.tipo_mensaje,
        moments: message.momentos_entrega,
      })),
    };
  } catch (error) {
    throw toMessageError(error);
  }
};
