import { apiClient } from '@/shared/utils/apiClient.jsx';

import { toMessageError } from '../services/notificationMessages.js';
import { PAGE_SIZE } from '../types/notificationMessages.js';

import { ADMIN_NOTIFICATIONS } from './adminNotificationsUrl.js';

export const listNotificationMessages = async ({
  type,
  state,
  offset = 0,
  signal,
} = {}) => {
  try {
    const { data } = await apiClient.get(`${ADMIN_NOTIFICATIONS}/mensajes`, {
      params: {
        ...(type ? { tipo_mensaje: type } : {}),
        ...(state ? { estado: state } : {}),
        offset,
        limit: PAGE_SIZE,
      },
      signal,
    });

    return {
      items: data.items.map((item) => ({
        id: item.id_mensaje,
        state: item.estado,
        type: item.tipo_mensaje,
        content: item.contenido_mensaje,
        moments: item.momentos_entrega,
        updatedAt: item.fecha_actualizacion,
      })),
      total: data.total,
      offset: data.offset,
    };
  } catch (error) {
    throw toMessageError(error);
  }
};
