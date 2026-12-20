import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../../../functions/api/[[path]].js';

describe('RF-02: proxy de autenticación de la PWA', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([401, 422, 429, 503])(
    'conserva HTTP %i y los encabezados de seguridad',
    async (status) => {
      const body = {
        statusCode: status,
        captcha_requerido: status === 401,
        codigo: status === 429 ? 'DEMASIADOS_INTENTOS' : undefined,
        reintentar_en_segundos: status === 429 ? 900 : undefined,
      };
      const fetchUpstream = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(
          Response.json(body, {
            status,
            headers: status === 429 ? { 'Retry-After': '900' } : {},
          }),
        );
      const request = new Request(
        'https://brisa.example/api/usuarios/iniciar-sesion',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CF-Connecting-IP': '192.0.2.42',
            'X-Forwarded-For': '203.0.113.99',
          },
          body: JSON.stringify({
            correoElectronico: 'qa@example.invalid',
            contrasena: 'clave',
            captchaToken: 'token',
          }),
        },
      );
      const response = await onRequest({
        request,
        env: { BACKEND_ORIGIN: 'https://backend.example' },
      });
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual(JSON.parse(JSON.stringify(body)));
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(response.headers.get('Retry-After')).toBe(
        status === 429 ? '900' : null,
      );
      const [destination, init] = fetchUpstream.mock.calls[0];
      expect(destination.href).toBe(
        'https://backend.example/usuarios/iniciar-sesion',
      );
      expect(init.headers.get('x-forwarded-for')).toBe('192.0.2.42');
      expect(await new Response(init.body).json()).toMatchObject({
        captchaToken: 'token',
      });
    },
  );
});
