import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ALERT_HISTORY_STATUS } from '../../../types/participantTracking.js';
import { useAlertHistory } from './useAlertHistory.js';

/*
 * React mínimo para entorno node: useState devuelve el estado inicial
 * (o el fijado en `react.preset` por posición) con un setter espía;
 * useEffect se guarda para ejecutarlo.
 */
const react = vi.hoisted(() => ({ setters: [], effects: [], preset: {} }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const position = react.setters.length;
    const setter = vi.fn();
    react.setters.push(setter);
    if (position in react.preset) return [react.preset[position], setter];
    return [typeof initial === 'function' ? initial() : initial, setter];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
}));

// Orden de los useState del hook.
const ALERTS = 0;
const STATUS = 1;
const LOADING = 2;
const ATTEMPT = 3;
const OFFSET = 5;
const PAGE = 6;
const FAILURE = 7;

const ALERT = Object.freeze({ type: 'CRAVING_ELEVADO', generatedAt: '2026-03-07T21:15:00-05:00' });

const granted = (changes = {}) => ({
  modo_consulta: 'SOLO_LECTURA',
  total: 2,
  offset: 0,
  limit: 20,
  items: [
    { id_alerta: 'u-1', tipo_alerta: 'CRAVING_ELEVADO', fuente_alerta: 'RF-63', fecha_generacion: '2026-03-07T21:15:00-05:00', estado_resolucion: 'ACTIVA', fecha_resolucion: null, notas: 'x@example.com' },
    { id_alerta: 'u-2', tipo_alerta: 'INACTIVIDAD', fuente_alerta: 'RF-68', fecha_generacion: '2026-02-01T10:00:00Z', estado_resolucion: 'RESUELTA', fecha_resolucion: '2026-02-02T10:00:00Z' },
  ],
  ...changes,
});

const source = (getHistory = vi.fn().mockResolvedValue(granted())) => ({ getHistory });

function render(args = {}, hook = useAlertHistory) {
  react.setters = [];
  react.effects = [];
  return hook({ cohortId: 'c-1', code: 'A7K2Q9', enabled: true, ...args });
}

async function loadWith(src, args = {}) {
  render({ source: src, ...args });
  react.effects[0]();
  await vi.waitFor(() => expect(react.setters[LOADING]).toHaveBeenLastCalledWith(false));
}

const lastValue = (position) => react.setters[position].mock.lastCall?.[0];

beforeEach(() => {
  react.setters = [];
  react.effects = [];
  react.preset = {};
});

describe('useAlertHistory', () => {
  it('sin habilitar (ficha sin confirmar, con error o cargando) no consulta ni expone nada', () => {
    const src = source();
    const result = render({ enabled: false, source: src });

    expect(react.effects[0]()).toBeUndefined();
    expect(src.getHistory).not.toHaveBeenCalled();
    expect(result).toMatchObject({ alerts: null, status: null, page: null, failure: null, isLoading: false, hasSummaryMismatch: false });
  });

  it('al deshabilitarse oculta un resultado anterior', () => {
    react.preset = { [ALERTS]: [{ ...ALERT, status: 'ACTIVA' }], [STATUS]: ALERT_HISTORY_STATUS.READY };

    expect(render({ enabled: false, source: source() })).toMatchObject({ alerts: null, status: null });
    expect(render({ enabled: true, source: source() }).alerts).toHaveLength(1);
  });

  it('habilitado: pide cohorte, código y primera página, y cuenta como cargando hasta tener resultado', async () => {
    const src = source();

    expect(render({ source: src }).isLoading).toBe(true);
    await loadWith(src);
    expect(src.getHistory).toHaveBeenCalledWith('c-1', 'A7K2Q9', { offset: 0, limit: 20 }, { signal: expect.any(AbortSignal) });
  });

  it('pide la página del desplazamiento en curso', async () => {
    react.preset = { [OFFSET]: 40 };
    const src = source();

    await loadWith(src);
    expect(src.getHistory).toHaveBeenCalledWith('c-1', 'A7K2Q9', { offset: 40, limit: 20 }, expect.anything());
  });

  it('autorizado: guarda solo los campos permitidos, de la más reciente a la más antigua, con su página', async () => {
    await loadWith(source());

    expect(lastValue(STATUS)).toBe(ALERT_HISTORY_STATUS.READY);
    expect(lastValue(ALERTS).map(({ status }) => status)).toEqual(['ACTIVA', 'RESUELTA']);
    expect(Object.keys(lastValue(ALERTS)[0]).sort()).toEqual(['generatedAt', 'id', 'resolvedAt', 'source', 'status', 'type']);
    expect(JSON.stringify(lastValue(ALERTS))).not.toMatch(/@/);
    expect(lastValue(PAGE)).toEqual({ total: 2, offset: 0, limit: 20, count: 2 });
  });

  it.each([
    ['sin alertas (204)', null, ALERT_HISTORY_STATUS.EMPTY],
    ['lista vacía con total 0', granted({ items: [], total: 0 }), ALERT_HISTORY_STATUS.EMPTY],
    ['items vacíos con total > 0 en la primera página', granted({ items: [] }), ALERT_HISTORY_STATUS.ERROR],
    ['otro modo de consulta', granted({ modo_consulta: 'ESCRITURA' }), ALERT_HISTORY_STATUS.ERROR],
    ['items inválido', granted({ items: 'x' }), ALERT_HISTORY_STATUS.ERROR],
  ])('%s: sin registros', async (_, response, status) => {
    await loadWith(source(vi.fn().mockResolvedValue(response)));

    expect(lastValue(STATUS)).toBe(status);
    expect(lastValue(ALERTS)).toBeNull();
  });

  it.each([
    [401, undefined, ALERT_HISTORY_STATUS.SESSION_REQUIRED],
    [403, 'SIN_PERMISO_INDIVIDUAL', ALERT_HISTORY_STATUS.DENIED],
    [403, undefined, ALERT_HISTORY_STATUS.DENIED],
    [404, 'PARTICIPANTE_NO_ENCONTRADO', ALERT_HISTORY_STATUS.NOT_FOUND],
    [404, 'COHORTE_NO_ENCONTRADA', ALERT_HISTORY_STATUS.COHORT_NOT_FOUND],
    [409, 'INCONSISTENCIA_PARTICIPANTE', ALERT_HISTORY_STATUS.INCONSISTENT],
    [503, 'M05_NO_DISPONIBLE', ALERT_HISTORY_STATUS.UNAVAILABLE],
    [500, 'ERROR_CONSULTA_SEGUIMIENTO', ALERT_HISTORY_STATUS.ERROR],
    [undefined, 'PARTICIPANTE_FUERA_DE_COHORTE', ALERT_HISTORY_STATUS.OUTSIDE_COHORT],
    [undefined, 'IDENTIFICADOR_INVALIDO', ALERT_HISTORY_STATUS.INVALID_CODE],
    [undefined, undefined, ALERT_HISTORY_STATUS.ERROR],
  ])('rechazo %s %s', async (status, codigo, expected) => {
    await loadWith(source(vi.fn().mockRejectedValue(Object.assign(new Error('x'), { status, codigo, mensaje: 'Texto del backend' }))));

    expect(lastValue(STATUS)).toBe(expected);
    expect(lastValue(ALERTS)).toBeNull();
    expect(lastValue(FAILURE)).toEqual({ status: status ?? null, codigo: codigo ?? null, mensaje: 'Texto del backend' });
  });

  it('el texto del error no decide: «no disponible» sin status ni código es un error genérico', async () => {
    await loadWith(source(vi.fn().mockRejectedValue(new Error('El módulo de seguimiento no se encuentra disponible'))));

    expect(lastValue(STATUS)).toBe(ALERT_HISTORY_STATUS.ERROR);
  });

  it('200 fuera de rango (items vacíos, total > 0) en una página posterior: vuelve a la primera', async () => {
    react.preset = { [OFFSET]: 40 };
    const getHistory = vi.fn().mockResolvedValueOnce(granted({ items: [], total: 25, offset: 40 }));

    await loadWith(source(getHistory));

    expect(getHistory).toHaveBeenCalledTimes(1);
    expect(react.setters[OFFSET]).toHaveBeenCalledWith(0);
    // No se confunde con un historial sin alertas ni se muestra un error.
    expect(react.setters[STATUS]).not.toHaveBeenCalledWith(ALERT_HISTORY_STATUS.EMPTY);
    expect(react.setters[STATUS]).not.toHaveBeenCalledWith(ALERT_HISTORY_STATUS.ERROR);
  });

  it('204 en una página posterior: vuelve una sola vez a la primera', async () => {
    react.preset = { [OFFSET]: 40 };
    const getHistory = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(granted());

    await loadWith(source(getHistory));

    // Una sola petición: la de la página 1 la hace el efecto al cambiar `offset`.
    expect(getHistory).toHaveBeenCalledTimes(1);
    expect(getHistory.mock.calls[0][2]).toEqual({ offset: 40, limit: 20 });
    expect(react.setters[OFFSET]).toHaveBeenCalledWith(0);
    expect(react.setters[STATUS]).not.toHaveBeenCalledWith(ALERT_HISTORY_STATUS.EMPTY);

    // Re-ejecución del efecto con el nuevo offset.
    react.preset = { [OFFSET]: 0 };
    await loadWith(source(getHistory));

    expect(getHistory).toHaveBeenCalledTimes(2);
    expect(getHistory.mock.calls[1][2]).toEqual({ offset: 0, limit: 20 });
    expect(lastValue(STATUS)).toBe(ALERT_HISTORY_STATUS.READY);
  });

  it('204 también al volver a la primera: vacío, sin más reintentos', async () => {
    react.preset = { [OFFSET]: 0 };
    const getHistory = vi.fn().mockResolvedValue(null);

    await loadWith(source(getHistory));

    expect(getHistory).toHaveBeenCalledTimes(1);
    expect(react.setters[OFFSET]).not.toHaveBeenCalled();
    expect(lastValue(STATUS)).toBe(ALERT_HISTORY_STATUS.EMPTY);
  });

  it('204 en la primera página no reintenta', async () => {
    const getHistory = vi.fn().mockResolvedValue(null);

    await loadWith(source(getHistory));

    expect(getHistory).toHaveBeenCalledTimes(1);
  });

  it('ignora la respuesta si la ficha ya se desmontó y cancela la petición', async () => {
    let resolve;
    let signal;
    const getHistory = (_cohort, _code, _page, options) => {
      signal = options.signal;
      return new Promise((done) => { resolve = done; });
    };
    render({ source: source(getHistory) });

    const cleanup = react.effects[0]();
    cleanup();
    resolve(granted());
    await new Promise((done) => setTimeout(done, 0));
    expect(signal.aborted).toBe(true);
    expect(react.setters[STATUS]).not.toHaveBeenCalledWith(ALERT_HISTORY_STATUS.READY);
    expect(react.setters[ALERTS].mock.calls.length).toBeGreaterThan(0);
    expect(react.setters[ALERTS].mock.calls.every(([value]) => value === null)).toBe(true);
  });

  it('avisa si las alertas activas del resumen difieren de las ACTIVA del historial', () => {
    react.preset = { [ALERTS]: [{ ...ALERT, status: 'ACTIVA' }], [STATUS]: ALERT_HISTORY_STATUS.READY };

    expect(render({ activeAlerts: [ALERT], source: source() }).hasSummaryMismatch).toBe(false);
    expect(render({ activeAlerts: [], source: source() }).hasSummaryMismatch).toBe(true);
    expect(render({ activeAlerts: null, source: source() }).hasSummaryMismatch).toBe(false);
  });

  it('un historial vacío frente a un resumen con alertas activas también se avisa', () => {
    react.preset = { [STATUS]: ALERT_HISTORY_STATUS.EMPTY };

    expect(render({ activeAlerts: [ALERT], source: source() }).hasSummaryMismatch).toBe(true);
    expect(render({ activeAlerts: [], source: source() }).hasSummaryMismatch).toBe(false);
  });

  it('con más de una página no se compara el resumen con el historial', () => {
    react.preset = {
      [ALERTS]: [{ ...ALERT, status: 'ACTIVA' }],
      [STATUS]: ALERT_HISTORY_STATUS.READY,
      [PAGE]: { total: 45, offset: 0, limit: 20, count: 1 },
    };

    expect(render({ activeAlerts: [], source: source() }).hasSummaryMismatch).toBe(false);
  });

  it('solo consulta: solo cambia de página o reintenta', () => {
    const result = render({ source: source() });

    expect(Object.keys(result).filter((key) => typeof result[key] === 'function').sort()).toEqual(['goTo', 'retry']);
    result.retry();
    expect(react.setters[ATTEMPT]).toHaveBeenCalledTimes(1);
    result.goTo(20);
    expect(react.setters[OFFSET]).toHaveBeenCalledWith(20);
  });
});
