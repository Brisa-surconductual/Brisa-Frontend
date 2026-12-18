import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { hookStub, renderDirect } from '../../test-utils/hookHarness.js';
import { useRecoverRequestPage } from '../RecoverRequestPage/hooks/useRecoverRequestPage.js';
import { RecoverRequestPage } from '../RecoverRequestPage/RecoverRequestPage.jsx';
import { useRecoverResetPage } from './hooks/useRecoverResetPage.js';
import { RecoverResetPage } from './RecoverResetPage.jsx';
import { toApiError } from '@/shared/utils/apiError.js';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  location: { state: null },
  solicitar: vi.fn(),
  actualizar: vi.fn(),
  requestState: null,
  resetState: null,
}));

vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/hookHarness.js')).mockReact(
    await importOriginal(),
  ));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mocks.navigate,
  useLocation: () => mocks.location,
}));

vi.mock('@/features/users/api/recuperacionContrasena.jsx', () => ({
  solicitarRecuperacionContrasena: (...args) => mocks.solicitar(...args),
  actualizarContrasena: (...args) => mocks.actualizar(...args),
}));

// Las páginas se pintan con un estado controlado del hook.
vi.mock('../RecoverRequestPage/hooks/useRecoverRequestPage.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRecoverRequestPage: () => mocks.requestState ?? actual.useRecoverRequestPage(),
  };
});
vi.mock('./hooks/useRecoverResetPage.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRecoverResetPage: () => mocks.resetState ?? actual.useRecoverResetPage(),
  };
});

const VALID_RESET = Object.freeze({ email: 'qa@example.com', code: '123456', password: 'Brisa#2026', confirmPassword: 'Brisa#2026' });
const event = () => ({ preventDefault: vi.fn() });
const page = (Component) => renderToStaticMarkup(<MemoryRouter><Component /></MemoryRouter>);
const resetView = (extra) => ({
  justRequested: false, form: { email: '', code: '', password: '', confirmPassword: '' }, errors: {},
  submitError: '', isSubmitting: false, remainingMs: 600000, isExpired: false, isCountdownLow: false,
  handleChange: vi.fn(), handleSubmit: vi.fn(), goBack: vi.fn(), ...extra,
});

beforeEach(() => {
  Object.values(mocks).forEach((value) => value?.mockReset?.());
  mocks.location = { state: null };
  mocks.requestState = null;
  mocks.resetState = null;
  globalThis.document = { getElementById: () => ({ focus: vi.fn() }) };
  globalThis.requestAnimationFrame = (callback) => callback();
});

afterEach(() => {
  delete globalThis.document;
  delete globalThis.requestAnimationFrame;
});

describe('Solicitud de recuperación (CP-02)', () => {
  it('valida el correo antes de llamar al endpoint', async () => {
    const { handleSubmit } = renderDirect(() => useRecoverRequestPage(), { 0: { email: 'no-es-correo' } });

    await handleSubmit(event());
    expect(mocks.solicitar).not.toHaveBeenCalled();
    expect(hookStub.setters[1]).toHaveBeenCalled();
  });

  it('continúa a la nueva contraseña ante una solicitud aceptada', async () => {
    mocks.solicitar.mockResolvedValue({ mensaje: 'Recibirás un código de recuperación al correo' });
    const { handleSubmit } = renderDirect(() => useRecoverRequestPage(), { 0: { email: 'qa@example.com' } });

    await handleSubmit(event());
    expect(mocks.solicitar).toHaveBeenCalledWith({ email: 'qa@example.com' });
    expect(mocks.navigate).toHaveBeenCalledWith('/recuperar/nueva', { state: { requestedEmail: 'qa@example.com' } });
  });

  it('mantiene el formulario y muestra el mensaje real del 429', async () => {
    const error = toApiError({ response: { status: 429, data: { statusCode: 429, message: 'Número máximo de solicitudes de recuperación alcanzado. Intenta nuevamente más tarde.', error: 'Too Many Requests' } } });
    mocks.solicitar.mockRejectedValue(error);
    const { handleSubmit } = renderDirect(() => useRecoverRequestPage(), { 0: { email: 'qa@example.com' } });
    await handleSubmit(event());
    expect(mocks.solicitar).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(hookStub.setters[2]).toHaveBeenLastCalledWith(error);
    expect(hookStub.setters[3]).toHaveBeenLastCalledWith(false);
  });

  it('permite corregir el correo y limpia el error anterior', () => {
    const { handleChange } = renderDirect(() => useRecoverRequestPage(), { 0: { email: 'qa@example.com' } });
    handleChange({ target: { name: 'email', value: 'otro@example.com' } });
    expect(hookStub.setters[2]).toHaveBeenCalledWith(null);
  });

  it('no revela si la cuenta existe y conserva el error del servidor', () => {
    mocks.requestState = {
      form: { email: '' }, errors: {}, submitError: { status: 429, mensaje: 'Número máximo de solicitudes de recuperación alcanzado. Intenta nuevamente más tarde.' },
      isSubmitting: false, handleChange: vi.fn(), handleSubmit: vi.fn(), goBack: vi.fn(),
    };
    const html = page(RecoverRequestPage);

    expect(html).toContain('Por seguridad, no confirmamos si el correo existe en el sistema.');
    expect(html).toMatch(/role="alert"[\s\S]*Número máximo de solicitudes de recuperación alcanzado/);
    expect(html).toMatch(/<label[^>]*for="email"/);
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});

describe('Restablecimiento (CP-03)', () => {
  it('con código vigente envía correo, código y contraseña y vuelve al login', async () => {
    mocks.actualizar.mockResolvedValue({});
    const { handleSubmit } = renderDirect(() => useRecoverResetPage(), { 0: VALID_RESET, 5: 60000 });

    await handleSubmit(event());
    expect(mocks.actualizar).toHaveBeenCalledWith({ email: 'qa@example.com', code: '123456', password: 'Brisa#2026' });
    expect(mocks.navigate).toHaveBeenCalledWith('/login', { replace: true, state: { passwordReset: true } });
  });

  it('precarga el correo recibido de la solicitud y permite editarlo', () => {
    mocks.location = { state: { requestedEmail: 'qa@example.com' } };
    const state = renderDirect(() => useRecoverResetPage());
    expect(state.form.email).toBe('qa@example.com');
    state.handleChange({ target: { name: 'email', value: 'otro@example.com' } });
    expect(hookStub.setters[0]).toHaveBeenCalledWith(expect.any(Function));
    const actualizar = hookStub.setters[0].mock.calls[0][0];
    expect(actualizar(state.form).email).toBe('otro@example.com');
  });

  it('permite acceso directo y exige un correo válido antes de enviar', async () => {
    expect(renderDirect(() => useRecoverResetPage()).form.email).toBe('');
    for (const email of ['', 'sin-correo']) {
      const { handleSubmit } = renderDirect(() => useRecoverResetPage(), { 0: { ...VALID_RESET, email }, 5: 60000 });
      await handleSubmit(event());
      expect(hookStub.setters[1]).toHaveBeenCalledWith({ email: 'Ingresa un correo válido.' });
      expect(mocks.actualizar).not.toHaveBeenCalled();
    }
  });

  it('conserva el formulario y muestra un error genérico ante código inválido', async () => {
    mocks.actualizar.mockRejectedValue({ response: { status: 400 } });
    const { handleSubmit } = renderDirect(() => useRecoverResetPage(), { 0: VALID_RESET, 5: 60000 });
    await handleSubmit(event());
    expect(hookStub.setters[2]).toHaveBeenLastCalledWith(
      'El código de recuperación no es válido o ha expirado. Verifica el código e intenta nuevamente.',
    );
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(hookStub.setters[3]).toHaveBeenLastCalledWith(false);
  });

  it('con el código expirado no envía nada', async () => {
    const { handleSubmit, isExpired } = renderDirect(() => useRecoverResetPage(), { 0: VALID_RESET, 5: 0 });

    expect(isExpired).toBe(true);
    await handleSubmit(event());
    expect(mocks.actualizar).not.toHaveBeenCalled();
  });

  it('conserva la cuenta regresiva de 15 minutos y el umbral de aviso', () => {
    const state = renderDirect(() => useRecoverResetPage(), { 5: 20000 });

    expect(hookStub.initials[5]).toBeGreaterThan(14 * 60 * 1000);
    expect(state.isCountdownLow).toBe(true);
    expect(hookStub.effects).toHaveLength(1);
  });

  it('muestra el tiempo, el aviso de envío y el estado expirado con texto', () => {
    mocks.resetState = resetView({ justRequested: true, remainingMs: 125000 });
    const vigente = page(RecoverResetPage);
    expect(vigente).toContain('2:05');
    expect(vigente).toContain('Recibimos tu solicitud. Si corresponde, recibirás un correo con los próximos pasos.');
    expect(vigente).toMatch(/<label[^>]*for="email"/);

    mocks.resetState = resetView({ remainingMs: 0, isExpired: true });
    const expirado = page(RecoverResetPage);
    expect(expirado).toMatch(/role="alert"[\s\S]*El código ha expirado/);
    expect(expirado).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(expirado.match(/<main/g)).toHaveLength(1);
  });
});
