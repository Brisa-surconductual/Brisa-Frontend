import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NOTIFICATIONS_BANNER_TEXT as TEXT } from '../../types/notificationsBannerText.js';
import { PUSH_STATUS } from '../../types/pushStatus.js';
import { ACTIVATION_ERROR, pushStore } from '../../utils/pushStore.js';

import { PushNotificationsPrompt } from './PushNotificationsPrompt.jsx';

afterEach(() => vi.restoreAllMocks());

describe('Aviso de notificaciones conectado al estado del dispositivo', () => {
  it.each([
    ['SIN_CONEXION', TEXT.error.offline, TEXT.error.generic],
    [ACTIVATION_ERROR, TEXT.error.generic, TEXT.error.offline],
    ['OTRO_CODIGO', TEXT.error.generic, TEXT.error.offline],
  ])(
    'una activación fallida con %s muestra su texto',
    (errorCode, shown, hidden) => {
      const state = {
        status: PUSH_STATUS.ERROR,
        dismissed: false,
        errorCode,
        ios: false,
      };
      vi.spyOn(pushStore, 'getSnapshot').mockReturnValue(state);

      const html = renderToStaticMarkup(<PushNotificationsPrompt />);

      expect(html).toContain(shown);
      expect(html).not.toContain(hidden);
    },
  );
});
