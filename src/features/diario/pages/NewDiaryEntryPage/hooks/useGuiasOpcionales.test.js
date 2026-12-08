import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { obtenerGuias } from '../../../api/guias/obtenerGuias.js';
import { useGuiasOpcionales } from './useGuiasOpcionales.js';

/*
 * React mínimo (entorno node): cada «apertura» de la pantalla es un montaje
 * nuevo con su propio estado. La red está simulada; nada toca el backend.
 */
const react = vi.hoisted(() => ({ setGuias: null, effects: [] }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    react.setGuias = vi.fn();
    return [initial, react.setGuias];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
}));

vi.mock('../../../api/guias/obtenerGuias.js', () => ({
  obtenerGuias: vi.fn(),
}));

const SEMANA_4 = [
  { texto: 'Guía ficticia de la semana 4 (1)' },
  { texto: 'Guía ficticia de la semana 4 (2)' },
];
const SEMANA_5 = [{ texto: 'Guía ficticia de la semana 5' }];

// Monta el hook sin correr sus efectos.
function montar(hook = useGuiasOpcionales) {
  react.effects = [];
  return hook();
}

// Monta el hook, corre su efecto y espera a que la promesa se resuelva.
async function abrirPantalla() {
  const guias = montar();
  const limpiar = react.effects[0]();
  const setGuias = react.setGuias;

  await vi.waitFor(() => expect(obtenerGuias).toHaveBeenCalled());
  await Promise.resolve();
  await Promise.resolve();

  return { guias, setGuias, limpiar };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('localStorage', { getItem: vi.fn(), setItem: vi.fn() });
  vi.stubGlobal('sessionStorage', { getItem: vi.fn(), setItem: vi.fn() });
});

afterEach(() => vi.unstubAllGlobals());

describe('useGuiasOpcionales (RF-41)', () => {
  it('empieza sin guías: no hay panel mientras llega la respuesta', () => {
    obtenerGuias.mockReturnValue(new Promise(() => {}));

    expect(montar()).toEqual([]);
  });

  it('una consulta por apertura, sin parámetros', async () => {
    obtenerGuias.mockResolvedValue(SEMANA_4);

    const { setGuias } = await abrirPantalla();

    expect(obtenerGuias).toHaveBeenCalledTimes(1);
    expect(obtenerGuias).toHaveBeenCalledWith();
    expect(setGuias).toHaveBeenCalledWith(SEMANA_4);
  });

  it('CA-4: al abrir de nuevo consulta otra vez y muestra solo la unidad vigente', async () => {
    obtenerGuias.mockResolvedValueOnce(SEMANA_4);
    const primera = await abrirPantalla();
    primera.limpiar();

    obtenerGuias.mockResolvedValueOnce(SEMANA_5);
    const segunda = await abrirPantalla();

    expect(obtenerGuias).toHaveBeenCalledTimes(2);
    expect(primera.setGuias.mock.calls).toEqual([[SEMANA_4]]);
    // Estado nuevo: reemplaza, no acumula guías de la unidad anterior.
    expect(segunda.guias).toEqual([]);
    expect(segunda.setGuias.mock.calls).toEqual([[SEMANA_5]]);
  });

  it('sin caché persistente: no lee ni escribe almacenamiento del navegador', async () => {
    obtenerGuias.mockResolvedValue(SEMANA_4);

    await abrirPantalla();

    expect(localStorage.getItem).not.toHaveBeenCalled();
    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(sessionStorage.getItem).not.toHaveBeenCalled();
    expect(sessionStorage.setItem).not.toHaveBeenCalled();
  });

  it('CA-2: sin unidad activa o sin guías queda la lista vacía', async () => {
    obtenerGuias.mockResolvedValue([]);

    const { setGuias } = await abrirPantalla();

    expect(setGuias).toHaveBeenCalledWith([]);
  });

  it.each([
    ['red', Object.assign(new Error('sin red'), { reintentable: true })],
    ['403', { status: 403, codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE' }],
    ['503', { status: 503, codigo: 'DIARIO_NO_DISPONIBLE' }],
  ])('un fallo (%s) se ignora: sin panel y sin propagar el error', async (_, error) => {
    obtenerGuias.mockRejectedValue(error);

    const { setGuias } = await abrirPantalla();

    expect(setGuias).not.toHaveBeenCalled();
  });

  it('si la pantalla se cierra antes de la respuesta, no actualiza nada', async () => {
    let responder;
    obtenerGuias.mockReturnValue(new Promise((r) => (responder = r)));
    montar();
    const setGuias = react.setGuias;
    const limpiar = react.effects[0]();

    limpiar();
    responder(SEMANA_4);
    await Promise.resolve();
    await Promise.resolve();

    expect(setGuias).not.toHaveBeenCalled();
  });
});
