import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { listarHistorial } from '../../../api/historial/listarHistorial.js';
import { obtenerEstadosEmocionales } from '../../../api/catalogos/obtenerEstadosEmocionales.js';
import { obtenerConfiguracion } from '../../../api/configuracion/obtenerConfiguracion.js';
import { FILTROS_VACIOS } from '../../../services/historialDiario.js';
import { TEXTO_HISTORIAL } from '../../../types/diario.js';

import { useDiaryHistoryPage } from './useDiaryHistoryPage.js';
import { useEstadosFiltro } from './useEstadosFiltro.js';

/*
 * React mínimo para entorno node: useState devuelve el valor inicial (o el
 * fijado por posición) con un setter espía; useEffect se guarda para correrlo.
 */
const react = vi.hoisted(() => ({
  setters: [],
  effects: [],
  values: {},
  index: 0,
}));
const navigate = vi.hoisted(() => vi.fn());

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const position = react.index++;
    const setter = vi.fn();
    react.setters.push(setter);
    return [
      position in react.values ? react.values[position] : initial,
      setter,
    ];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('../../../api/historial/listarHistorial.js', () => ({
  listarHistorial: vi.fn(),
}));
vi.mock('../../../api/catalogos/obtenerEstadosEmocionales.js', () => ({
  obtenerEstadosEmocionales: vi.fn(),
}));
vi.mock('../../../api/configuracion/obtenerConfiguracion.js', () => ({
  obtenerConfiguracion: vi.fn(),
}));

// Orden de los useState del hook.
const BORRADOR = 0;
const FILTROS = 1;
const OFFSET = 2;
const INTENTO = 3;
const CONSULTA = 4;

function montar(hook, values = {}) {
  Object.assign(react, { setters: [], effects: [], values, index: 0 });
  return hook();
}

const fijado = (posicion) => react.setters[posicion].mock.lastCall?.[0];
const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));
const datos = { items: [], total: 25, offset: 20, limit: 20 };

beforeEach(() => {
  vi.clearAllMocks();
  listarHistorial.mockResolvedValue(datos);
});

describe('useDiaryHistoryPage (RF-47)', () => {
  it('consulta con los filtros aplicados y el offset, sin configuración', async () => {
    const filtros = { ...FILTROS_VACIOS, nivel: '3' };
    montar(useDiaryHistoryPage, { [FILTROS]: filtros, [OFFSET]: 20 });
    react.effects[0]();
    await esperar();

    expect(listarHistorial).toHaveBeenCalledWith({ ...filtros, offset: 20 });
    expect(obtenerConfiguracion).not.toHaveBeenCalled();
  });

  it('una respuesta vieja no pisa a la nueva', async () => {
    montar(useDiaryHistoryPage);
    const limpiar = react.effects[0]();
    limpiar();
    await esperar();

    expect(react.setters[CONSULTA]).not.toHaveBeenCalled();
  });

  it('cambiar un filtro lo aplica y vuelve a la página 1', () => {
    const page = montar(useDiaryHistoryPage, { [OFFSET]: 20 });
    page.cambiarFiltro('nivel', '2');

    expect(fijado(FILTROS)).toEqual({ ...FILTROS_VACIOS, nivel: '2' });
    expect(fijado(OFFSET)).toBe(0);
  });

  it.each([
    ['a medio teclear', '', '0202-11-28'],
    ['con rango inválido', '2026-11-29', '2026-11-28'],
  ])('una fecha %s se muestra pero no se consulta', (_, inicio, fin) => {
    const page = montar(useDiaryHistoryPage, {
      [BORRADOR]: { ...FILTROS_VACIOS, fechaInicio: inicio },
    });
    page.cambiarFiltro('fechaFin', fin);

    expect(fijado(BORRADOR).fechaFin).toBe(fin);
    expect(react.setters[FILTROS]).not.toHaveBeenCalled();
    expect(react.setters[OFFSET]).not.toHaveBeenCalled();
  });

  it('una fecha a medias no retiene los demás filtros', () => {
    const aplicados = { ...FILTROS_VACIOS, fechaFin: '2026-11-28' };
    const page = montar(useDiaryHistoryPage, {
      [BORRADOR]: { ...FILTROS_VACIOS, fechaFin: '0026-11-28' },
      [FILTROS]: aplicados,
    });
    page.cambiarFiltro('nivel', '2');

    expect(fijado(FILTROS)).toEqual({ ...aplicados, nivel: '2' });
  });

  it.each([
    ['con entradas', [{ id: 'e1' }], FILTROS_VACIOS, 'LISTA'],
    ['sin entradas', [], FILTROS_VACIOS, 'VACIO'],
    [
      'filtrada sin entradas',
      [],
      { ...FILTROS_VACIOS, nivel: '1' },
      'SIN_RESULTADOS',
    ],
  ])('una consulta %s queda lista', async (_, items, filtros, lista) => {
    const total = items.length;
    listarHistorial.mockResolvedValue({ items, total, offset: 0, limit: 20 });
    montar(useDiaryHistoryPage, { [FILTROS]: filtros });
    react.effects[0]();
    await esperar();

    expect(fijado(CONSULTA)).toMatchObject({ estado: 'listo', lista, items });
  });

  it('un error tardío se ignora', async () => {
    listarHistorial.mockRejectedValue(
      toApiError({ response: { status: 401, data: {} } }),
    );
    montar(useDiaryHistoryPage);
    react.effects[0]()();
    await esperar();

    expect(react.setters[CONSULTA]).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('limpiar vuelve a los filtros vacíos y a la página 1', () => {
    const aplicados = { ...FILTROS_VACIOS, nivel: '3' };
    const page = montar(useDiaryHistoryPage, {
      [BORRADOR]: aplicados,
      [FILTROS]: aplicados,
      [OFFSET]: 20,
    });
    page.limpiarFiltros();

    expect(fijado(FILTROS)).toEqual(FILTROS_VACIOS);
    expect(fijado(OFFSET)).toBe(0);
  });

  it('reintentar repite la consulta', () => {
    montar(useDiaryHistoryPage).reintentar();

    expect(fijado(INTENTO)(0)).toBe(1);
  });

  it('el offset de otra página sale del limit del servidor', () => {
    const page = montar(useDiaryHistoryPage, {
      [CONSULTA]: { estado: 'listo', pagina: { limit: 20 } },
    });
    page.irAPagina(3);

    expect(fijado(OFFSET)).toBe(40);
  });

  it('un fallo sin codigo deja el texto de RF-47 y ningún dato', async () => {
    listarHistorial.mockRejectedValue(
      toApiError({ response: { status: 500, data: {} } }),
    );
    montar(useDiaryHistoryPage);
    react.effects[0]();
    await esperar();

    expect(fijado(CONSULTA)).toEqual({
      estado: 'error',
      error: expect.objectContaining({ mensaje: TEXTO_HISTORIAL.FALLO_CARGA }),
    });
  });

  it('401 lleva al inicio de sesión', async () => {
    listarHistorial.mockRejectedValue(
      toApiError({ response: { status: 401, data: {} } }),
    );
    montar(useDiaryHistoryPage);
    react.effects[0]();
    await esperar();

    expect(navigate).toHaveBeenCalledWith('/login', { replace: true });
  });
});

describe('useEstadosFiltro (A-096)', () => {
  it('fija los estados del catálogo', async () => {
    const estados = [{ codigo: 'NEUTRO', etiqueta: 'Neutro' }];
    obtenerEstadosEmocionales.mockResolvedValue(estados);
    montar(useEstadosFiltro);
    react.effects[0]();
    await esperar();

    expect(fijado(0)).toEqual(estados);
  });

  it('con 403 o caído no fija estados ni navega', async () => {
    obtenerEstadosEmocionales.mockRejectedValue(
      toApiError({ response: { status: 403, data: {} } }),
    );

    expect(montar(useEstadosFiltro)).toEqual([]);
    react.effects[0]();
    await esperar();

    expect(react.setters[0]).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
