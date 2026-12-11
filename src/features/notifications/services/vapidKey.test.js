import { describe, expect, it } from 'vitest';

import { urlBase64ToUint8Array } from './vapidKey.js';

describe('urlBase64ToUint8Array', () => {
  it('convierte base64 URL a bytes (con y sin relleno)', () => {
    // "hola" = aG9sYQ== en base64.
    expect([...urlBase64ToUint8Array('aG9sYQ')]).toEqual([104, 111, 108, 97]);
    expect([...urlBase64ToUint8Array('aG9sYQ==')]).toEqual([104, 111, 108, 97]);
  });

  it('traduce los caracteres propios de base64 URL (- y _)', () => {
    // 0xfb 0xff = "-_8" en base64 URL ("+/8=" en base64 estándar).
    expect([...urlBase64ToUint8Array('-_8')]).toEqual([0xfb, 0xff]);
  });

  it('una clave VAPID pública de 65 bytes mide 65', () => {
    const key = 'B'.repeat(86);

    expect(urlBase64ToUint8Array(key)).toHaveLength(64);
    expect(urlBase64ToUint8Array(`${key}Q`)).toHaveLength(65);
  });
});
