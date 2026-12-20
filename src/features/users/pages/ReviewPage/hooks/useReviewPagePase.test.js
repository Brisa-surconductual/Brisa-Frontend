import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderDirect } from '../../../test-utils/hookHarness.js';
import { useReviewPage } from './useReviewPage.js';

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), crear: vi.fn(), account: {} }));

vi.mock('react', async (importOriginal) =>
  (await import('../../../test-utils/hookHarness.js')).mockReact(await importOriginal()),
);
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: '/registro/revision', state: null }),
}));
vi.mock('@/app/providers/index.js', () => ({
  useAuth: () => ({ login: vi.fn(), logout: vi.fn(), waitForSessionEnd: vi.fn() }),
}));
vi.mock('../../../hooks/useRegistration.js', () => ({
  useRegistration: () => ({
    account: mocks.account,
    consent: { status: 'VIGENTE' },
    baseline: {},
    modifiedFields: [],
    saveAccount: vi.fn(),
    startReviewEdit: vi.fn(),
  }),
}));
vi.mock('../../BaselinePage/utils/baselineForm.js', () => ({ normalizeBaselineForm: () => ({}) }));
vi.mock('../../../api/resgistratio.jsx', () => ({ registroUsuario: mocks.crear }));
vi.mock('../../../api/sesion.jsx', () => ({ sesionActual: vi.fn() }));

const confirm = () => renderDirect(() => useReviewPage()).handleConfirmation();

describe('Pase de registro al confirmar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.account = { email: 'qa@x.com', password: 'Clave123!', paseRegistro: 'pase' };
    mocks.crear.mockResolvedValue({});
  });

  it('envía el pase al crear la cuenta', async () => {
    await confirm();

    expect(mocks.crear).toHaveBeenCalledWith(expect.objectContaining({ paseRegistro: 'pase' }));
  });

  it('si el pase venció vuelve al primer paso con el mensaje del backend', async () => {
    mocks.crear.mockRejectedValue({
      response: { status: 422, data: { codigo: 'PASE_REGISTRO_INVALIDO', message: 'Venció.' } },
    });
    await confirm();

    expect(mocks.navigate).toHaveBeenCalledWith('/registro/cuenta', {
      replace: true,
      state: { verificationExpired: 'Venció.' },
    });
  });
});
