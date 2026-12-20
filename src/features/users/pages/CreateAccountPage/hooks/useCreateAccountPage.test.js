import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hookStub, renderDirect } from '../../../test-utils/hookHarness.js';
import { useCreateAccountPage } from './useCreateAccountPage.js';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  saveAccount: vi.fn(),
  verificar: vi.fn(),
  captcha: {},
  account: null,
  location: { state: null },
}));

vi.mock('react', async (importOriginal) =>
  (await import('../../../test-utils/hookHarness.js')).mockReact(await importOriginal()),
);
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => mocks.location,
}));
vi.mock('../../../hooks/useRegistration.js', () => ({
  useRegistration: () => ({ account: mocks.account, saveAccount: mocks.saveAccount }),
}));
vi.mock('../../../hooks/useCaptcha.js', () => ({ useCaptcha: () => mocks.captcha }));
vi.mock('../../../api/verificacionRegistro.js', () => ({ verificarRegistro: mocks.verificar }));

const form = { email: 'qa@x.com', password: 'Clave123!', confirmPassword: 'Clave123!' };
const event = () => ({ preventDefault: vi.fn() });
const page = () => renderDirect(() => useCreateAccountPage(), { 0: form });
const apiError = (status, data) => ({ response: { status, data } });

describe('Primer paso del registro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('requestAnimationFrame', vi.fn());
    mocks.captcha = { ready: true, token: 't', reset: vi.fn() };
    mocks.account = null;
    mocks.location = { state: null };
  });
  afterEach(() => vi.unstubAllGlobals());

  it('verifica, guarda el pase en el contexto y avanza', async () => {
    mocks.verificar.mockResolvedValue({ paseRegistro: 'pase' });
    await page().handleSubmit(event());

    expect(mocks.verificar).toHaveBeenCalledWith({ email: form.email, captchaToken: 't' });
    expect(mocks.saveAccount).toHaveBeenCalledWith({
      email: form.email,
      password: form.password,
      paseRegistro: 'pase',
    });
    expect(mocks.navigate).toHaveBeenCalledWith('/registro/consentimiento', { replace: true });
  });

  it('no envía mientras falta el token', async () => {
    mocks.captcha.ready = false;
    await page().handleSubmit(event());

    expect(mocks.verificar).not.toHaveBeenCalled();
  });

  it('muestra el correo duplicado en el campo y reinicia el captcha', async () => {
    mocks.verificar.mockRejectedValue(apiError(409, { message: 'Ya registrada.' }));
    await page().handleSubmit(event());

    const updater = hookStub.setters[1].mock.calls.at(-1)[0];
    expect(updater({})).toEqual({ email: 'Ya registrada.' });
    expect(mocks.captcha.reset).toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del backend cuando la verificación no está disponible', async () => {
    mocks.verificar.mockRejectedValue(apiError(503, { message: 'No disponible.' }));
    await page().handleSubmit(event());

    expect(hookStub.setters[2]).toHaveBeenLastCalledWith('No disponible.');
    expect(mocks.captcha.reset).toHaveBeenCalled();
    expect(mocks.saveAccount).not.toHaveBeenCalled();
  });

  it('al volver por un pase vencido muestra el mensaje y conserva el correo', () => {
    mocks.account = { email: 'qa@x.com' };
    mocks.location = { state: { verificationExpired: 'La verificación venció.' } };
    const result = renderDirect(() => useCreateAccountPage());

    expect(result.submitError).toBe('La verificación venció.');
    expect(result.form.email).toBe('qa@x.com');
  });
});
