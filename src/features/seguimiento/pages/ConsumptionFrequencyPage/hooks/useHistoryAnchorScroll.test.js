import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHistoryAnchorScroll } from './useHistoryAnchorScroll.js';

/*
 * React y el router mínimos para entorno node: el efecto se ejecuta a mano,
 * la referencia persiste entre "renders" del mismo montaje y `document` es
 * un doble con la sección del histórico.
 */
const fake = vi.hoisted(() => ({ effects: [], hash: '', key: 'k1', ref: { current: null } }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useEffect(effect, deps) {
    fake.effects.push({ effect, deps });
  },
  useRef() {
    return fake.ref;
  },
}));

vi.mock('react-router-dom', () => ({
  useLocation: () => ({ hash: fake.hash, key: fake.key }),
}));

const target = { scrollIntoView: vi.fn(), focus: vi.fn() };
const getElementById = vi.fn((id) => (id === 'historial-unidades' ? target : null));

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function run(isReady, hash, key = 'k1', hook = useHistoryAnchorScroll) {
  fake.effects = [];
  fake.hash = hash;
  fake.key = key;
  hook(isReady);
  fake.effects[0].effect();
  return fake.effects[0].deps;
}

beforeEach(() => {
  vi.clearAllMocks();
  fake.ref = { current: null };
  vi.stubGlobal('document', { getElementById });
});

afterEach(() => vi.unstubAllGlobals());

describe('useHistoryAnchorScroll (RF-73)', () => {
  it('con #historial-unidades y la frecuencia lista, desplaza y enfoca la sección', () => {
    const deps = run(true, '#historial-unidades');

    expect(target.scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(target.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(deps).toEqual([true, '#historial-unidades', 'k1']);
  });

  it('mientras la frecuencia carga no hace nada: la sección aún no existe', () => {
    run(false, '#historial-unidades');
    expect(getElementById).not.toHaveBeenCalled();
  });

  it.each(['', '#otra-cosa'])('sin el ancla del histórico (%j) no desplaza', (hash) => {
    run(true, hash);
    expect(target.scrollIntoView).not.toHaveBeenCalled();
  });

  it('al recargar la frecuencia (cambio de unidad o actualizar) no vuelve a desplazar', () => {
    run(true, '#historial-unidades');
    run(false, '#historial-unidades');
    run(true, '#historial-unidades');

    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(target.focus).toHaveBeenCalledTimes(1);
  });

  it('una nueva navegación al histórico (otra clave) vuelve a desplazar', () => {
    run(true, '#historial-unidades', 'k1');
    run(true, '#historial-unidades', 'k2');

    expect(target.scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it('si la sección no existe, no la marca como atendida y lo intenta en el siguiente render', () => {
    getElementById.mockReturnValueOnce(null);
    run(true, '#historial-unidades');
    expect(target.scrollIntoView).not.toHaveBeenCalled();

    run(true, '#historial-unidades');
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
