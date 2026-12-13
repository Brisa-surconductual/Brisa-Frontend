import { describe, expect, it } from 'vitest';

import { SESSION_END_REASON } from '../config/sessionConfig.js';

import { shouldRemovePushSubscription } from './pushSessionPolicy.js';

describe('baja de la suscripción push al terminar la sesión', () => {
  it('solo con el cierre manual', () => {
    expect(shouldRemovePushSubscription(SESSION_END_REASON.MANUAL)).toBe(true);
  });

  it.each([SESSION_END_REASON.INACTIVITY, SESSION_END_REASON.EXPIRED, null])(
    'conserva la suscripción con el motivo %s',
    (reason) => {
      expect(shouldRemovePushSubscription(reason)).toBe(false);
    },
  );
});
