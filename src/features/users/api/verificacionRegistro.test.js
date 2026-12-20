import { beforeEach, describe, expect, it, vi } from 'vitest';

import { verificarRegistro } from './verificacionRegistro.js';

const post = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/utils/apiClient.jsx', () => ({ apiClient: { post } }));

describe('POST /usuarios/registro/verificacion', () => {
  beforeEach(() => {
    post.mockReset();
  });

  it('envía el correo normalizado y el token, y devuelve el pase', async () => {
    post.mockResolvedValue({ data: { paseRegistro: 'pase' } });

    await expect(verificarRegistro({ email: ' QA@X.COM ', captchaToken: 't' })).resolves.toEqual({
      paseRegistro: 'pase',
    });
    expect(post).toHaveBeenCalledWith(expect.stringMatching(/\/usuarios\/registro\/verificacion$/), {
      correoElectronico: 'qa@x.com',
      captchaToken: 't',
    });
  });

  it('sin token no envía el campo', async () => {
    post.mockResolvedValue({ data: {} });
    await verificarRegistro({ email: 'qa@x.com', captchaToken: '' });

    expect(post.mock.calls[0][1]).toEqual({ correoElectronico: 'qa@x.com' });
  });

  it('lanza el error normalizado', async () => {
    post.mockRejectedValue({
      response: { status: 409, data: { codigo: 'CORREO_DUPLICADO', message: 'Ya registrada.' } },
    });

    await expect(verificarRegistro({ email: 'qa@x.com' })).rejects.toMatchObject({
      status: 409,
      codigo: 'CORREO_DUPLICADO',
      mensaje: 'Ya registrada.',
    });
  });
});
