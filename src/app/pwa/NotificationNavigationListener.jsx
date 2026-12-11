import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  PUSH_MESSAGE,
  onServiceWorkerMessage,
} from '@/features/notifications/index.js';

// Al tocar una notificación con la app abierta, el service worker enfoca la
// ventana y envía la ruta; aquí se navega sin recargar. Solo rutas internas.
export function NotificationNavigationListener() {
  const navigate = useNavigate();

  useEffect(
    () =>
      onServiceWorkerMessage(window, (message) => {
        if (
          message.type === PUSH_MESSAGE.NOTIFICATION_OPEN &&
          typeof message.url === 'string' &&
          message.url.startsWith('/') &&
          !message.url.startsWith('//')
        ) {
          navigate(message.url);
        }
      }),
    [navigate],
  );

  return null;
}
