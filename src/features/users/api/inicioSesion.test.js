import { afterEach, describe, expect, it, vi } from 'vitest';
import { iniciarSesion } from './inicioSesion.jsx';

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('../../../shared/utils/apiClient.jsx', () => ({ apiClient: { post } }));

describe('API de inicio de sesión RF-02', () => {
  afterEach(() => {
    post.mockReset();
    vi.unstubAllGlobals();
  });

  it('conserva el contrato de login sin captcha y guarda CSRF solo con éxito', async () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    post.mockResolvedValue({ data: { csrfToken: 'csrf-prueba' } });
    await iniciarSesion({ email: ' QA@example.com ', password: 'Clave123!' });
    expect(post).toHaveBeenCalledWith(
      expect.stringMatching(/\/usuarios\/iniciar-sesion$/),
      { correoElectronico: 'QA@example.com', contrasena: 'Clave123!' },
    );
    expect(setItem).toHaveBeenCalledWith('csrfToken', 'csrf-prueba');
  });

  it('envía el token cuando está disponible y conserva los errores del backend', async () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    post.mockRejectedValue({
      response: {
        status: 422,
        data: {
          statusCode: 422,
          message:
            'No fue posible validar la verificación. Intente nuevamente.',
          codigo: 'CAPTCHA_INVALIDO',
        },
      },
    });
    await expect(
      iniciarSesion({
        email: 'qa@example.com',
        password: 'Clave123!',
        captchaToken: 'token-unico',
      }),
    ).rejects.toMatchObject({
      status: 422,
      codigo: 'CAPTCHA_INVALIDO',
      mensaje: 'No fue posible validar la verificación. Intente nuevamente.',
    });
    expect(post).toHaveBeenCalledWith(
      expect.stringMatching(/\/usuarios\/iniciar-sesion$/),
      {
        correoElectronico: 'qa@example.com',
        contrasena: 'Clave123!',
        captchaToken: 'token-unico',
      },
    );
    expect(setItem).not.toHaveBeenCalled();
  });
});
