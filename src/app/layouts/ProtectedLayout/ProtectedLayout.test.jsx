import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { SESSION_END_REASON } from '@/app/config/sessionConfig.js';

import { ProtectedLayout } from './ProtectedLayout.jsx';

// RF-49: quién monta la nube y con qué.
const m = vi.hoisted(() => ({ auth: null, aviso: false, nube: vi.fn() }));

vi.mock('react-router-dom', () => ({ Outlet: () => null }));
vi.mock('@/app/providers/index.js', () => ({ useAuth: () => m.auth }));
vi.mock('@/features/diario/index.js', () => ({
  SuggestedWordsCloud: (props) => {
    m.nube(props);
    return null;
  },
}));
vi.mock('@/shared/hooks/useInactivityTimeout.js', () => ({
  useInactivityTimeout: () => ({ isWarning: m.aviso, remainingMs: 0 }),
}));
vi.mock('@/shared/components/ui/SessionTimeoutModal/index.js', () => ({
  SessionTimeoutModal: () => null,
}));
vi.mock('./hooks/useSessionActivitySync.js', () => ({
  useSessionActivitySync: () => ({}),
}));

function pintar(auth = {}) {
  m.auth = {
    isAuthenticated: true,
    isEndingSession: false,
    role: 'ESTUDIANTE',
    endSession: vi.fn(() => Promise.resolve()),
    ...auth,
  };
  renderToStaticMarkup(<ProtectedLayout />);
  return m.nube.mock.calls.at(-1)?.[0];
}

beforeEach(() => {
  m.aviso = false;
  m.nube.mockClear();
});

describe('ProtectedLayout · nube de palabras', () => {
  it.each([
    ['otro rol', { role: 'PSICOLOGO' }],
    ['sin sesión', { isAuthenticated: false }],
    ['cerrando sesión', { isEndingSession: true }],
  ])('%s: no la monta', (_caso, auth) => {
    expect(pintar(auth)).toBeUndefined();
  });

  it('estudiante: la monta, sin pausa y protegiendo el toque al SOS', () => {
    const props = pintar();

    expect(props.pausada).toBe(false);
    expect(props.toqueExento).toContain('sos-boton-ayuda');
  });

  it('la pausa con el aviso de inactividad', () => {
    m.aviso = true;

    expect(pintar().pausada).toBe(true);
  });

  it('un 401 de la nube cierra la sesión como vencida', () => {
    pintar().onSesionVencida();

    expect(m.auth.endSession).toHaveBeenCalledWith({
      reason: SESSION_END_REASON.EXPIRED,
    });
  });
});
