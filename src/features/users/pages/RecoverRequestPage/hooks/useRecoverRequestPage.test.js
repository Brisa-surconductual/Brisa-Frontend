import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderDirect } from '../../../test-utils/hookHarness.js';
import { useRecoverRequestPage } from './useRecoverRequestPage.js';

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), solicitar: vi.fn(), captcha: {} }));

vi.mock('react', async (importOriginal) =>
  (await import('../../../test-utils/hookHarness.js')).mockReact(await importOriginal()),
);
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('../../../hooks/useCaptcha.js', () => ({ useCaptcha: () => mocks.captcha }));
vi.mock('@/features/users/api/recuperacionContrasena.jsx', () => ({
  solicitarRecuperacionContrasena: mocks.solicitar,
}));

const submit = () =>
  renderDirect(() => useRecoverRequestPage(), { 0: { email: 'qa@x.com' } })
    .handleSubmit({ preventDefault: vi.fn() });

describe('Solicitud de recuperación con captcha', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.captcha = { ready: true, token: 't', reset: vi.fn() };
  });

  it('envía el token', async () => {
    mocks.solicitar.mockResolvedValue({});
    await submit();

    expect(mocks.solicitar).toHaveBeenCalledWith({ email: 'qa@x.com', captchaToken: 't' });
  });

  it('no envía sin token', async () => {
    mocks.captcha.ready = false;
    await submit();

    expect(mocks.solicitar).not.toHaveBeenCalled();
  });

  it('reinicia el captcha tras un rechazo', async () => {
    mocks.solicitar.mockRejectedValue({ response: { status: 422, data: {} } });
    await submit();

    expect(mocks.captcha.reset).toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
