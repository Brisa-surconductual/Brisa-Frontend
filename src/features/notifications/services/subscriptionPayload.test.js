import { describe, expect, it } from 'vitest';

import { toRegisterBody } from './subscriptionPayload.js';

const subscription = (endpoint) => ({
  toJSON: () => ({
    endpoint,
    expirationTime: null,
    keys: { p256dh: 'clave-p', auth: 'clave-a' },
  }),
});

describe('toRegisterBody', () => {
  it('envía endpoint y claves, sin expirationTime', () => {
    expect(toRegisterBody(subscription('https://push/1'))).toEqual({
      endpoint: 'https://push/1',
      keys: { p256dh: 'clave-p', auth: 'clave-a' },
    });
  });

  it('al renovar indica el endpoint que reemplaza', () => {
    expect(
      toRegisterBody(subscription('https://push/2'), 'https://push/1'),
    ).toMatchObject({ endpoint_anterior: 'https://push/1' });
  });

  it('no envía endpoint_anterior si es el mismo o no hay uno', () => {
    expect(
      toRegisterBody(subscription('https://push/1'), 'https://push/1'),
    ).not.toHaveProperty('endpoint_anterior');
    expect(
      toRegisterBody(subscription('https://push/1'), null),
    ).not.toHaveProperty('endpoint_anterior');
  });
});
