import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaptchaWidget } from '../../../components/CaptchaWidget/index.js';
import {
  findAll,
  hookStub,
  renderDirect,
} from '../../../test-utils/hookHarness.js';
import { LoginCaptcha } from '../components/LoginCaptcha.jsx';
import { LoginForm } from '../components/LoginForm.jsx';
import { LoginPage } from '../LoginPage.jsx';
import { useLoginPage } from './useLoginPage.js';

const mocks = vi.hoisted(() => ({
  iniciarSesion: vi.fn(),
  login: vi.fn(),
  navigate: vi.fn(),
  waitForSessionEnd: vi.fn(),
  location: { state: null },
}));

vi.mock('react', async (importOriginal) =>
  (await import('../../../test-utils/hookHarness.js')).mockReact(
    await importOriginal(),
  ),
);
vi.mock('react-router-dom', () => ({
  useLocation: () => mocks.location,
  useNavigate: () => mocks.navigate,
}));
vi.mock('@/app/providers/index.js', () => ({
  useAuth: () => ({
    login: mocks.login,
    waitForSessionEnd: mocks.waitForSessionEnd,
  }),
}));
vi.mock('../../../api/inicioSesion.jsx', () => ({
  iniciarSesion: mocks.iniciarSesion,
}));

const form = { email: 'qa@example.com', password: 'Clave123!' };
const event = () => ({ preventDefault: vi.fn() });
const captcha = (token = '') => ({ required: true, token, version: 1 });
const now = 1_000_000;

function render(values = {}) {
  return renderDirect(() => useLoginPage(), { 0: form, 6: now, ...values });
}

describe('Control de intentos de inicio de sesión en la PWA', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.location.state = null;
    vi.spyOn(Date, 'now').mockReturnValue(now);
    mocks.waitForSessionEnd.mockResolvedValue(undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('activa el captcha cuando el 401 lo exige', async () => {
    mocks.iniciarSesion.mockRejectedValue({
      response: {
        status: 401,
        data: { captcha_requerido: true, message: 'Credenciales inválidas.' },
      },
    });
    await render().handleSubmit(event());
    const captchaUpdater = hookStub.setters[4].mock.calls.at(-1)[0];
    expect(
      captchaUpdater({ required: false, token: '', version: 1 }),
    ).toMatchObject({ required: true, token: '' });
    expect(hookStub.setters[2]).toHaveBeenCalledWith('Credenciales inválidas.');
    expect(mocks.login).not.toHaveBeenCalled();
  });

  it('no envía credenciales mientras falta la prueba de verificación o está en pausa', async () => {
    await render({ 4: captcha() }).handleSubmit(event());
    await render({ 5: new Map([[form.email, now + 60_000]]) }).handleSubmit(
      event(),
    );
    expect(mocks.iniciarSesion).not.toHaveBeenCalled();
  });

  it('envía el token una vez y fija la pausa a partir del 429', async () => {
    mocks.iniciarSesion.mockRejectedValue({
      response: {
        status: 429,
        data: { codigo: 'DEMASIADOS_INTENTOS', reintentar_en_segundos: 900 },
      },
    });
    await render({ 4: captcha('prueba-unica') }).handleSubmit(event());
    expect(mocks.iniciarSesion).toHaveBeenCalledWith({
      ...form,
      captchaToken: 'prueba-unica',
    });
    const consumed = hookStub.setters[4].mock.calls[0][0];
    expect(consumed(captcha('prueba-unica'))).toEqual({
      required: true,
      token: '',
      version: 2,
    });
    const pauseUpdater = hookStub.setters[5].mock.calls[0][0];
    expect(pauseUpdater(new Map()).get(form.email)).toBe(now + 900_000);
    expect(mocks.login).not.toHaveBeenCalled();
  });

  // Sin DOM no se monta el widget real: se recorren las props que lo conectan.
  it('el token que entrega el widget llega al estado del hook', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site');
    const find = (tree, type) => findAll(tree, (node) => node.type === type)[0];
    const page = renderDirect(LoginPage, { 0: form, 4: captcha(), 6: now });
    const setCaptcha = hookStub.setters[4];

    const loginForm = renderDirect(LoginForm, {}, find(page, LoginForm).props);
    const loginCaptcha = find(loginForm, LoginCaptcha);
    const widget = find(LoginCaptcha(loginCaptcha.props), CaptchaWidget);
    widget.props.onToken('del-widget');

    expect(setCaptcha.mock.calls[0][0](captcha())).toEqual(
      captcha('del-widget'),
    );
    vi.unstubAllEnvs();
  });

  // El widget remontado al enviar puede entregar antes de que llegue el rechazo.
  async function rechazarTrasNuevoToken(error) {
    let state = captcha('viejo');
    const aplicar = () => {
      for (const [update] of hookStub.setters[4].mock.calls.splice(0))
        state = update(state);
    };
    mocks.iniciarSesion.mockImplementation(async () => {
      aplicar();
      state = { ...state, token: 'nuevo' };
      throw error;
    });
    await render({ 4: state }).handleSubmit(event());
    aplicar();
    return state;
  }

  it('conserva el token nuevo que llega antes del rechazo', async () => {
    const state = await rechazarTrasNuevoToken({
      response: { status: 401, data: { captcha_requerido: true } },
    });
    expect(state).toEqual({ required: true, token: 'nuevo', version: 2 });
  });

  it('descarta el token si el captcha deja de exigirse', async () => {
    const state = await rechazarTrasNuevoToken({
      response: { status: 429, data: { reintentar_en_segundos: 900 } },
    });
    expect(state).toEqual({ required: false, token: '', version: 2 });
  });

  it('habilita el ingreso al vencer la pausa y conserva el rol de psicología', async () => {
    mocks.iniciarSesion.mockResolvedValue({
      idUsuario: 'usuario',
      rol: 'COORDINADOR_PSI',
      estadoRegistro: 'REGISTRO_COMPLETO',
      alcance: 'COMPLETA',
      limiteInactividadMinutos: 15,
    });
    const page = render({ 5: new Map([[form.email, now]]) });
    expect(page.isPaused).toBe(false);
    await page.handleSubmit(event());
    expect(mocks.login).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'COORDINADOR_PSI', alcance: 'COMPLETA' }),
    );
    expect(mocks.navigate).toHaveBeenCalledWith('/app', { replace: true });
  });

  const ingresar = async (rol, estadoRegistro = 'REGISTRO_COMPLETO') => {
    mocks.location.state = {
      from: {
        pathname: '/app/administrativo/cohortes',
        search: '?notificacion=n-1',
      },
    };
    mocks.iniciarSesion.mockResolvedValue({ rol, estadoRegistro });
    await render().handleSubmit(event());
  };

  it('vuelve al destino que pidió antes de iniciar sesión', async () => {
    await ingresar('ADMINISTRATIVO');
    expect(mocks.navigate).toHaveBeenCalledWith(
      '/app/administrativo/cohortes?notificacion=n-1',
      { replace: true },
    );
  });

  it('va a su inicio si el destino no es de su rol', async () => {
    await ingresar('ESTUDIANTE');
    expect(mocks.navigate).toHaveBeenCalledWith('/app', { replace: true });
  });

  it('con consentimiento pendiente no salta al destino', async () => {
    await ingresar('ADMINISTRATIVO', 'PENDIENTE_CONSENTIMIENTO');
    expect(mocks.navigate).toHaveBeenCalledWith('/registro/consentimiento', {
      replace: true,
    });
  });

  it('mantiene el rol de una respuesta con envoltura y permite usar otro correo', async () => {
    mocks.iniciarSesion.mockResolvedValue({
      rol: 'ADMINISTRATIVO',
      estadoRegistro: 'REGISTRO_COMPLETO',
      respuesta: { idUsuario: 'id', alcance: 'COMPLETA' },
    });
    const page = render({ 5: new Map([['otro@example.com', now + 60_000]]) });
    expect(page.isPaused).toBe(false);
    await page.handleSubmit(event());
    expect(mocks.login).toHaveBeenCalledWith(
      expect.objectContaining({
        role: 'ADMINISTRATIVO',
        estadoRegistro: 'REGISTRO_COMPLETO',
      }),
    );
  });
});
