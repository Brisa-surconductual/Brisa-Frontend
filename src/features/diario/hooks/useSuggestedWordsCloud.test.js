import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { evaluarSugerencia } from '../api/sugerencias/evaluarSugerencia.js';
import { EVENTO_CHAT_COMPLETADO } from '../types/diario.js';

import { useSuggestedWordsCloud } from './useSuggestedWordsCloud.js';

// Cableado del anfitrión con React mínimo: los efectos se corren a mano.
const react = vi.hoisted(() => ({ efectos: [] }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (inicial) => [inicial(), () => {}],
  useEffect: (efecto) => react.efectos.push(efecto),
  useSyncExternalStore: (_suscribir, leer) => leer(),
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/app/estudiante' }),
}));
vi.mock('../api/sugerencias/evaluarSugerencia.js', () => ({
  evaluarSugerencia: vi.fn(),
}));
vi.mock('../api/sugerencias/responderSugerencia.js', () => ({
  responderSugerencia: vi.fn(),
}));

// Se invoca fuera de React: el alias evita la regla de hooks.
const anfitrion = useSuggestedWordsCloud;
const origenes = () => evaluarSugerencia.mock.calls.map(([origen]) => origen);
const turno = () => new Promise((resolve) => setTimeout(resolve));

function montar(props) {
  react.efectos = [];
  anfitrion({ origenInicial: 'LOGIN', pausada: false, ...props });
  return react.efectos.map((efecto) => efecto());
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  evaluarSugerencia.mockResolvedValue(null);
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal(
    'document',
    Object.assign(new EventTarget(), { visibilityState: 'visible' }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useSuggestedWordsCloud', () => {
  it('evalúa al entrar, al salir del chat y al volver a usar la app', async () => {
    montar();
    await turno();
    window.dispatchEvent(new Event(EVENTO_CHAT_COMPLETADO));
    await turno();
    vi.advanceTimersByTime(6 * 60 * 1000);
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('pointerdown'));
    expect(origenes()).toEqual(['LOGIN', 'CHAT']);
    document.dispatchEvent(new Event('click'));
    await turno();

    expect(origenes()).toEqual(['LOGIN', 'CHAT', 'REAPERTURA']);
  });

  it('al desmontar deja de escuchar', async () => {
    const limpiezas = montar();
    await turno();
    limpiezas.forEach((limpiar) => limpiar?.());
    window.dispatchEvent(new Event(EVENTO_CHAT_COMPLETADO));

    expect(origenes()).toEqual(['LOGIN']);
  });

  it('entrega la sesión vencida a quien lo monta', async () => {
    const onSesionVencida = vi.fn();
    evaluarSugerencia.mockRejectedValue({ status: 401 });

    montar({ onSesionVencida });
    await turno();

    expect(onSesionVencida).toHaveBeenCalledOnce();
  });
});
