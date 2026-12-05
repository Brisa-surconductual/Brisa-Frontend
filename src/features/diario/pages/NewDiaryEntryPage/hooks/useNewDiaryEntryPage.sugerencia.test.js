import { beforeEach, describe, expect, it, vi } from 'vitest';

import { registrarEntrada } from '../../../api/entradas/registrarEntrada.js';

import { useNewDiaryEntryPage } from './useNewDiaryEntryPage.js';

// React mínimo para entorno node: el estado persiste entre «renders».
const react = vi.hoisted(() => ({ slots: [], cursor: 0, effects: [] }));
const router = vi.hoisted(() => ({ navigate: vi.fn(), state: null }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (initial) => {
    const i = react.cursor++;
    if (!(i in react.slots)) {
      react.slots[i] = typeof initial === 'function' ? initial() : initial;
    }
    return [
      react.slots[i],
      (valor) => {
        react.slots[i] =
          typeof valor === 'function' ? valor(react.slots[i]) : valor;
      },
    ];
  },
  useRef: (current) => {
    const i = react.cursor++;
    react.slots[i] ??= { current };
    return react.slots[i];
  },
  useEffect: (efecto) => react.effects.push(efecto),
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => router.navigate,
  useLocation: () => ({
    pathname: '/app/estudiante/diario/nueva',
    state: router.state,
  }),
}));
vi.mock('../../../api/entradas/registrarEntrada.js', () => ({
  registrarEntrada: vi.fn(),
}));
vi.mock('../../../api/catalogos/obtenerEstadosEmocionales.js', () => ({
  obtenerEstadosEmocionales: () => Promise.resolve([]),
}));
vi.mock('../../../api/configuracion/obtenerConfiguracion.js', () => ({
  obtenerConfiguracion: () => Promise.resolve({ limitePalabras: 100 }),
}));

// Se invoca fuera de React: el alias evita la regla de hooks.
const pagina = useNewDiaryEntryPage;

function pintar() {
  react.cursor = 0;
  react.effects = [];
  return pagina();
}

// Monta como en desarrollo (StrictMode): los efectos corren dos veces.
async function montar(state) {
  router.state = state;
  pintar();
  const limpiezas = react.effects.map((efecto) => efecto());
  limpiezas.forEach((limpiar) => limpiar?.());
  react.effects.forEach((efecto) => efecto());
  await new Promise((resolve) => setTimeout(resolve));
  router.state = null;
  return pintar();
}

async function guardar() {
  pintar().seleccionarEstado('NEUTRO');
  pintar().seleccionarNivel(1);
  await pintar().enviar();
  return pintar();
}

const sugerencia = {
  palabrasSugeridas: ['energía', 'claro'],
  idSugerencia: 's1',
};

beforeEach(() => {
  vi.resetAllMocks();
  react.slots = [];
  vi.stubGlobal('document', { getElementById: () => null });
});

describe('useNewDiaryEntryPage · sugerencia (RF-49)', () => {
  it('precarga, cuenta las palabras y limpia el estado de ruta', async () => {
    const page = await montar(sugerencia);

    expect(page.texto).toBe('energía claro ');
    expect(page.palabras).toBe(2);
    expect(router.navigate).toHaveBeenCalledWith(
      '/app/estudiante/diario/nueva',
      { replace: true, state: null },
    );
  });

  it('con precarga el foco va al final del texto', async () => {
    const campo = { focus: vi.fn(), setSelectionRange: vi.fn() };
    vi.stubGlobal('document', { getElementById: () => campo });
    await montar(sugerencia);

    // `montar` no repite los efectos tras cargar: se corren sobre ese render.
    react.effects.forEach((efecto) => efecto());

    expect(campo.focus).toHaveBeenCalled();
    expect(campo.setSelectionRange).toHaveBeenCalledWith(14, 14);
  });

  it('guarda con el id y «Escribir otra» queda vacía y sin id', async () => {
    registrarEntrada.mockResolvedValue({ idEntrada: 'e1' });
    await montar(sugerencia);

    await guardar();
    pintar().escribirOtra();
    expect(pintar().texto).toBe('');
    pintar().cambiarTexto('otra');
    await guardar();

    expect(registrarEntrada.mock.calls.map(([e]) => e.idSugerencia)).toEqual([
      's1',
      null,
    ]);
  });

  it('tras un 409 de sugerencia, el siguiente «Guardar» va sin id', async () => {
    registrarEntrada.mockRejectedValue({
      status: 409,
      codigo: 'DIARIO_SUGERENCIA_INVALIDA',
      mensaje: 'x',
    });
    await montar(sugerencia);

    const page = await guardar();
    expect(page.texto).toBe('energía claro ');
    expect(page.errorEnvio.error.mensaje).toBe('x');
    await page.enviar();

    expect(registrarEntrada.mock.calls.map(([e]) => e.idSugerencia)).toEqual([
      's1',
      null,
    ]);
  });

  it('sin estado de ruta no navega ni envía id', async () => {
    registrarEntrada.mockResolvedValue({ idEntrada: 'e1' });
    const page = await montar(null);

    expect(page.texto).toBe('');
    expect(router.navigate).not.toHaveBeenCalled();
    page.cambiarTexto('hola');
    await guardar();

    expect(registrarEntrada.mock.calls[0][0].idSugerencia).toBeNull();
  });
});
