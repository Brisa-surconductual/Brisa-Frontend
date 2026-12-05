import { afterEach, describe, expect, it, vi } from 'vitest';

import { ESTADO_CONVERSACION } from '../utils/conversationState.js';
import { EVENTO_SALIDA_COMPLETADA } from '../utils/salidaCompletada.js';

import { useAvisoSalidaCompletada } from './useAvisoSalidaCompletada.js';

const react = vi.hoisted(() => ({ ref: null, efectos: [] }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useRef: (inicial) => (react.ref ??= { current: inicial }),
  useEffect: (efecto) => react.efectos.push(efecto),
}));

const aviso = useAvisoSalidaCompletada;

function pintar(estado) {
  react.efectos = [];
  aviso(estado);
  return react.efectos;
}

afterEach(() => vi.unstubAllGlobals());

describe('useAvisoSalidaCompletada', () => {
  it.each([
    [ESTADO_CONVERSACION.COMPLETADA, 1],
    [ESTADO_CONVERSACION.LISTO, 0],
  ])('al desmontar en %s avisa %i vez', (final, veces) => {
    react.ref = null;
    const destino = new EventTarget();
    const oyente = vi.fn();
    destino.addEventListener(EVENTO_SALIDA_COMPLETADA, oyente);
    vi.stubGlobal('window', destino);

    // Monta cargando y luego cambia de estado, como la página.
    const [, alMontar] = pintar(ESTADO_CONVERSACION.CARGANDO);
    const desmontar = alMontar();
    const [guardar] = pintar(final);
    guardar();
    expect(oyente).not.toHaveBeenCalled();
    desmontar();

    expect(oyente).toHaveBeenCalledTimes(veces);
  });
});
