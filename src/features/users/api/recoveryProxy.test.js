import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../../../functions/api/[[path]].js';

describe('RF-07: proxy de la PWA', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([202, 429])('conserva HTTP %i y el cuerpo del backend', async (status) => {
    const body = status === 202
      ? { mensaje: 'Recibirás un código de recuperación al correo' }
      : { statusCode: 429, message: 'Número máximo de solicitudes de recuperación alcanzado. Intenta nuevamente más tarde.' };
    const fetchUpstream = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(body, { status }));
    const request = new Request('https://brisa.example/api/usuarios/envio-codigo-recuperacion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '192.0.2.10',
        'X-Forwarded-For': '203.0.113.99',
      },
      body: JSON.stringify({ correoElectronico: 'qa@example.invalid' }),
    });
    const response = await onRequest({ request, env: { BACKEND_ORIGIN: 'https://backend.example' } });
    expect(response.status).toBe(status);
    expect(await response.json()).toEqual(body);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const [destination, init] = fetchUpstream.mock.calls[0];
    expect(destination.href).toBe('https://backend.example/usuarios/envio-codigo-recuperacion');
    expect(init.headers.get('x-forwarded-for')).toBe('192.0.2.10');
  });
});
