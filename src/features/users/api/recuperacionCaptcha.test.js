import { describe, expect, it, vi } from 'vitest';

import { solicitarRecuperacionContrasena } from './recuperacionContrasena.jsx';

const post = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/utils/apiClient.jsx', () => ({ apiClient: { post } }));

describe('Recuperación con captcha', () => {
  it('envía captchaToken junto al correo', async () => {
    post.mockResolvedValue({ data: {} });
    await solicitarRecuperacionContrasena({ email: 'qa@x.com', captchaToken: 't' });

    expect(post.mock.calls[0][1]).toEqual({ correoElectronico: 'qa@x.com', captchaToken: 't' });
  });
});
