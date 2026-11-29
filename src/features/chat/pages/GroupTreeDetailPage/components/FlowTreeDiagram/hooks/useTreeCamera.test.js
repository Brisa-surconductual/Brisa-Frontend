import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ESCALA_MAX, MARGEN_ENCUADRE } from '../utils/treeCamera.js';
import { useTreeCamera } from './useTreeCamera.js';

// ADR-0002: sin jsdom. React y motion se simulan; el hook se invoca como
// función y sus efectos se ejecutan a mano.
const react = vi.hoisted(() => ({
  cells: [],
  refs: [],
  effects: [],
  index: 0,
  refIndex: 0,
  renders: 0,
}));
const motion = vi.hoisted(() => ({ values: [], animate: vi.fn() }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = initial;
    return [
      react.cells[i],
      (valor) => {
        react.cells[i] = valor;
        react.renders += 1;
      },
    ];
  },
  useRef(initial) {
    const i = react.refIndex++;
    if (!(i in react.refs)) react.refs[i] = { current: initial };
    return react.refs[i];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
  useCallback: (fn) => fn,
}));

vi.mock('motion/react', () => ({
  useMotionValue(inicial) {
    const valor = {
      actual: inicial,
      get: () => valor.actual,
      set: (v) => (valor.actual = v),
    };
    motion.values.push(valor);
    return valor;
  },
  animate: (...args) => {
    motion.animate(...args);
    const [valor, destino] = args;
    valor.set(destino); // termina al instante en la prueba
    return { stop: vi.fn() };
  },
}));

const CONTENIDO = { ancho: 1500, alto: 900 };
let observado;

class ResizeObserverFalso {
  constructor(callback) {
    this.callback = callback;
  }
  observe(elemento) {
    observado = { elemento, callback: this.callback };
  }
  disconnect() {}
}

function elemento(ancho, alto) {
  return {
    tamaño: { width: ancho, height: alto },
    getBoundingClientRect() {
      return this.tamaño;
    },
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
  };
}

// Renderiza el hook; la primera vez ejecuta sus efectos (montaje).
function render(
  { reducir = false, montar = false } = {},
  hook = useTreeCamera,
) {
  react.index = 0;
  react.refIndex = 0;
  react.effects = [];
  const camara = hook({ contenido: CONTENIDO, reducirMovimiento: reducir });
  if (montar) {
    camara.viewportRef.current = elemento(800, 600);
    react.effects.forEach((effect) => effect());
    observado.callback();
  }
  return camara;
}

const [x, y, escala] = [0, 1, 2];
const valor = (i) => motion.values[i].get();
const puntero = (extra) => ({
  button: 0,
  pointerId: 7,
  currentTarget: observado.elemento,
  stopPropagation: vi.fn(),
  preventDefault: vi.fn(),
  ...extra,
});

beforeEach(() => {
  react.cells = [];
  react.refs = [];
  react.renders = 0;
  motion.values = [];
  motion.animate.mockReset();
  vi.stubGlobal('ResizeObserver', ResizeObserverFalso);
});
afterEach(() => vi.unstubAllGlobals());

describe('useTreeCamera', () => {
  it('al medir el viewport encuadra el árbol sin animar', () => {
    render({ montar: true });

    expect(motion.animate).not.toHaveBeenCalled();
    expect(valor(escala)).toBeCloseTo((800 - MARGEN_ENCUADRE * 2) / 1500);
    expect(valor(x) + CONTENIDO.ancho * valor(escala)).toBeCloseTo(
      800 - MARGEN_ENCUADRE,
    );
  });

  it('un clic sin moverse no captura el puntero ni mueve la cámara', () => {
    const camara = render({ montar: true });
    const antes = [valor(x), valor(y)];

    camara.manejadores.onPointerDown(puntero({ clientX: 100, clientY: 100 }));
    camara.manejadores.onPointerMove(puntero({ clientX: 102, clientY: 101 }));
    camara.manejadores.onPointerUp(puntero());
    const clic = puntero();
    camara.manejadores.onClickCapture(clic);

    expect(observado.elemento.setPointerCapture).not.toHaveBeenCalled();
    expect([valor(x), valor(y)]).toEqual(antes);
    expect(clic.stopPropagation).not.toHaveBeenCalled();
  });

  it('arrastrar mueve la cámara sin renders de React y descarta el clic final', () => {
    const camara = render({ montar: true });
    const inicio = [valor(x), valor(y)];
    const rendersAntes = react.renders;

    camara.manejadores.onPointerDown(puntero({ clientX: 100, clientY: 100 }));
    camara.manejadores.onPointerMove(puntero({ clientX: 140, clientY: 130 }));
    camara.manejadores.onPointerMove(puntero({ clientX: 160, clientY: 150 }));

    expect(observado.elemento.setPointerCapture).toHaveBeenCalledWith(7);
    expect([valor(x), valor(y)]).toEqual([inicio[0] + 60, inicio[1] + 50]);
    expect(react.renders).toBe(rendersAntes);

    camara.manejadores.onPointerUp(puntero());
    const clic = puntero();
    camara.manejadores.onClickCapture(clic);
    expect(clic.stopPropagation).toHaveBeenCalled();
    expect(clic.preventDefault).toHaveBeenCalled();
  });

  it('acercar anima transform y respeta la escala máxima', () => {
    const camara = render({ montar: true });
    for (let i = 0; i < 20; i += 1) camara.acercar();

    expect(motion.animate).toHaveBeenCalled();
    expect(valor(escala)).toBe(ESCALA_MAX);
    expect(render().puedeAcercar).toBe(false);
  });

  it('con movimiento reducido la cámara cambia sin animación', () => {
    const camara = render({ reducir: true, montar: true });
    camara.acercar();
    camara.centrarEn({ x: 400, y: 300, ancho: 184, alto: 68 });
    camara.encuadrar();

    expect(motion.animate).not.toHaveBeenCalled();
  });

  it('al redimensionar reencuadra lo último encuadrado', () => {
    const camara = render({ montar: true });
    camara.centrarEn({ x: 400, y: 300, ancho: 184, alto: 68 });
    observado.elemento.tamaño = { width: 360, height: 400 };
    observado.callback();

    // La hoja sigue centrada en el viewport nuevo.
    expect(valor(x) + (400 + 92) * valor(escala)).toBeCloseTo(180);
    expect(valor(y) + (300 + 34) * valor(escala)).toBeCloseTo(200);
  });

  it('oculto (tamaño 0) no recalcula nada', () => {
    const camara = render({ montar: true });
    camara.acercar();
    const antes = valor(escala);
    observado.elemento.tamaño = { width: 0, height: 0 };
    observado.callback();

    expect(valor(escala)).toBe(antes);
  });
});
