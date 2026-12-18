import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/utils/apiClient.jsx';
import { actualizarContrasena, solicitarRecuperacionContrasena } from './recuperacionContrasena.jsx';

describe('RF-07: contrato HTTP de solicitud de recuperación', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([202, 201])('acepta el éxito HTTP %i y normaliza el correo', async (status) => {
    const respuesta = { mensaje: 'Recibirás un código de recuperación al correo' };
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status, data: respuesta });

    await expect(solicitarRecuperacionContrasena({ email: ' QA@EXAMPLE.COM ' })).resolves.toEqual(respuesta);
    expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/usuarios\/envio-codigo-recuperacion$/), { correoElectronico: 'qa@example.com' });
  });

  it('conserva el estado y el mensaje del límite de solicitudes', async () => {
    const message = 'Número máximo de solicitudes de recuperación alcanzado. Intenta nuevamente más tarde.';
    vi.spyOn(apiClient, 'post').mockRejectedValue({ response: { status: 429, data: { statusCode: 429, message, error: 'Too Many Requests' } } });

    await expect(solicitarRecuperacionContrasena({ email: 'qa@example.com' })).rejects.toMatchObject({
      status: 429, mensaje: message, reintentable: false,
    });
  });

  it('envía el correo normalizado junto al código y la nueva contraseña', async () => {
    const respuesta = { mensaje: 'Contraseña actualizada correctamente.' };
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ status: 200, data: respuesta });
    await expect(actualizarContrasena({ email: ' QA@EXAMPLE.COM ', code: ' 012345 ', password: 'Segura123!' })).resolves.toEqual(respuesta);
    expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/usuarios\/actualizar-contrasena$/), {
      correoElectronico: 'qa@example.com', codigo: '012345', nuevaContrasena: 'Segura123!',
    });
  });

  it('conserva el estado y el mensaje del error de restablecimiento', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue({
      response: { status: 400, data: { statusCode: 400, error: 'Bad Request', message: 'El código de recuperación no es válido o ha expirado.' } },
    });
    await expect(actualizarContrasena({ email: 'qa@example.com', code: '012345', password: 'Segura123!' })).rejects.toMatchObject({
      status: 400, mensaje: 'El código de recuperación no es válido o ha expirado.',
    });
  });
});
