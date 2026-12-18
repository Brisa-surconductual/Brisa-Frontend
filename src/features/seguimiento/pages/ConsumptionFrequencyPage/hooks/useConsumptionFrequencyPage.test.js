import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { consultarFrecuenciaConsumo } from '../../../api/consumo/consultarFrecuenciaConsumo.js';
import {
  frequencyResponse,
  PREVIOUS_UNIT_ID,
} from '../../../test-utils/consumptionFrequencyFixtures.js';
import { FREQUENCY_LOAD_STATUS as L } from '../../../types/consumptionFrequency.js';

import { useConsumptionFrequencyPage } from './useConsumptionFrequencyPage.js';

/*
 * React mínimo para entorno node: cada useState es una celda por orden de
 * llamada y los efectos se ejecutan a mano. La API es un doble: ninguna
 * petición real. Datos sintéticos.
 */
const react = vi.hoisted(() => ({ cells: [], effects: [], index: 0 }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = typeof initial === 'function' ? initial() : initial;
    return [
      react.cells[i],
      (update) => {
        react.cells[i] = typeof update === 'function' ? update(react.cells[i]) : update;
      },
    ];
  },
  useEffect(effect, deps) {
    react.effects.push({ effect, deps });
  },
}));

vi.mock('../../../api/consumo/consultarFrecuenciaConsumo.js', () => ({
  consultarFrecuenciaConsumo: vi.fn(),
}));

let result;

// El hook se recibe como argumento: aquí se invoca a mano, no como componente.
function render(hook = useConsumptionFrequencyPage) {
  react.index = 0;
  react.effects = [];
  result = hook();
  return result;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

// Ejecuta el efecto de carga, espera la respuesta y re-renderiza.
async function runLoad() {
  const cleanup = react.effects[0].effect();
  await flush();
  render();
  return cleanup;
}

const http = (status, codigo) =>
  toApiError({ response: { status, data: { status, codigo, mensaje: 'Del backend.' } } });

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.clearAllMocks();
  react.cells = [];
  render();
});

describe('useConsumptionFrequencyPage (RF-57 y RF-58)', () => {
  it('empieza cargando y consulta sin unidad', async () => {
    expect(result.isLoading).toBe(true);
    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse());

    await runLoad();

    const [args] = consultarFrecuenciaConsumo.mock.calls[0];
    expect(args.idUnidadTemporal).toBeUndefined();
    expect(args.signal).toBeInstanceOf(AbortSignal);
    expect(result.load.status).toBe(L.READY);
    expect(result.view.days).toHaveLength(14);
    expect(result.options.map((option) => option.id)).toEqual([null, PREVIOUS_UNIT_ID]);
  });

  it('una respuesta inválida no deja datos a la vista', async () => {
    consultarFrecuenciaConsumo.mockResolvedValue({ frecuencias_diarias: [] });

    await runLoad();

    expect(result.load.status).toBe(L.INVALID_RESPONSE);
    expect(result.view).toBeNull();
  });

  it.each([
    [401, 'NO_AUTENTICADO', L.UNAUTHENTICATED],
    [403, 'ROL_NO_PERMITIDO', L.DENIED],
    [500, 'ERROR', L.SERVER_ERROR],
  ])('un %s se clasifica sin datos parciales', async (status, codigo, expected) => {
    consultarFrecuenciaConsumo.mockRejectedValue(http(status, codigo));

    await runLoad();

    expect(result.load.status).toBe(expected);
    expect(result.view).toBeNull();
  });

  it('cambiar de unidad consulta con su UUID y conserva las opciones', async () => {
    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse());
    await runLoad();

    result.selectUnit(PREVIOUS_UNIT_ID);
    render();
    expect(result.isLoading).toBe(true);
    expect(result.selectedUnitId).toBe(PREVIOUS_UNIT_ID);

    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse({ historial_unidades: [] }));
    await runLoad();

    expect(consultarFrecuenciaConsumo.mock.calls[1][0].idUnidadTemporal).toBe(PREVIOUS_UNIT_ID);
    expect(result.load.status).toBe(L.READY);
    // La respuesta filtrada no reemplaza las opciones de la consulta sin filtro.
    expect(result.options).toHaveLength(2);
  });

  it('ignora un ID que el backend no entregó', async () => {
    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse());
    await runLoad();

    result.selectUnit('99999999-9999-4999-8999-999999999999');
    render();

    expect(result.selectedUnitId).toBeNull();
    expect(result.isLoading).toBe(false);
  });

  it('al cambiar de unidad cancela la consulta anterior e ignora su respuesta', async () => {
    const pending = deferred();
    consultarFrecuenciaConsumo.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    const { signal } = consultarFrecuenciaConsumo.mock.calls[0][0];
    cleanup();

    expect(signal.aborted).toBe(true);

    pending.resolve(frequencyResponse());
    await flush();
    render();

    expect(result.load.status).toBe(L.LOADING);
    expect(result.view).toBeNull();
  });

  it('una cancelación rechazada no se muestra como error', async () => {
    const pending = deferred();
    consultarFrecuenciaConsumo.mockReturnValueOnce(pending.promise);

    const cleanup = react.effects[0].effect();
    cleanup();
    pending.reject(Object.assign(new Error('canceled'), { code: 'ERR_CANCELED' }));
    await flush();
    render();

    expect(result.load.status).toBe(L.LOADING);
  });

  it('404 de unidad: volver a la unidad actual quita el filtro', async () => {
    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse());
    await runLoad();
    result.selectUnit(PREVIOUS_UNIT_ID);
    render();

    consultarFrecuenciaConsumo.mockRejectedValue(http(404, 'UNIDAD_TEMPORAL_NO_ENCONTRADA'));
    await runLoad();
    expect(result.load.status).toBe(L.UNIT_NOT_FOUND);

    result.showCurrentUnit();
    render();
    expect(result.selectedUnitId).toBeNull();
    expect(result.isLoading).toBe(true);
  });

  it('la recarga manual vuelve a consultar', async () => {
    consultarFrecuenciaConsumo.mockResolvedValue(frequencyResponse());
    await runLoad();

    const before = react.effects[0].deps;
    result.reload();
    render();

    expect(result.isLoading).toBe(true);
    expect(react.effects[0].deps).not.toEqual(before);
  });
});
