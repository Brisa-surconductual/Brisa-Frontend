import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getNotificationTraceability } from '../api/getNotificationTraceability.js';

import { useNotificationTraceability } from './useNotificationTraceability.js';

/*
 * React mínimo para entorno node: el estado se conserva entre renders y cada
 * efecto se vuelve a ejecutar (con su limpieza) solo si cambian sus
 * dependencias.
 */
const react = vi.hoisted(() => ({
  cells: [],
  effects: [],
  index: 0,
  effect: 0,
}));

vi.mock('react', () => ({
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) {
      react.cells[i] = typeof initial === 'function' ? initial() : initial;
    }
    const set = (update) => {
      react.cells[i] =
        typeof update === 'function' ? update(react.cells[i]) : update;
    };
    return [react.cells[i], set];
  },
  useEffect(run, deps) {
    const i = react.effect++;
    const previous = react.effects[i];
    const changed =
      !previous || deps.some((dep, k) => !Object.is(dep, previous.deps[k]));
    if (changed) react.effects[i] = { ...previous, run, deps, pending: true };
  },
}));
vi.mock('../api/getNotificationTraceability.js', () => ({
  getNotificationTraceability: vi.fn(),
}));

let hook;

function render(run = useNotificationTraceability) {
  react.index = 0;
  react.effect = 0;
  hook = run();
  for (const effect of react.effects) {
    if (!effect.pending) continue;
    effect.cleanup?.();
    effect.cleanup = effect.run();
    effect.pending = false;
  }
  return hook;
}

// Deja salir la petición y pinta lo que haya respondido.
async function settle() {
  await vi.runAllTimersAsync();
  return render();
}

const response = (total, from = '2026-12-18', to = '2026-12-31') => ({
  periodo: { fecha_inicio: from, fecha_fin: to },
  total,
  por_estado: { ENTREGADA: total },
  por_causa: {},
  por_tipo: {},
});

const submit = () => hook.submit({ preventDefault: () => {} });
const calls = () => getNotificationTraceability.mock.calls;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-31T15:00:00Z') });
  vi.resetAllMocks();
  getNotificationTraceability.mockResolvedValue(response(3));
  Object.assign(react, { cells: [], effects: [] });
});

afterEach(() => vi.useRealTimers());

describe('useNotificationTraceability', () => {
  it('al abrir consulta una sola vez los últimos 14 días', async () => {
    render();
    expect(hook.isLoading).toBe(true);
    await settle();

    expect(calls()).toHaveLength(1);
    expect(calls()[0][0]).toMatchObject({
      from: '2026-12-18',
      to: '2026-12-31',
    });
    expect(hook).toMatchObject({ isLoading: false, error: null });
    expect(hook.report.total).toBe(3);
  });

  it('el doble montaje de StrictMode no duplica la consulta auditada', async () => {
    render();
    const [effect] = react.effects;
    effect.cleanup();
    effect.cleanup = effect.run();
    await settle();

    expect(calls()).toHaveLength(1);
    expect(calls()[0][0].signal.aborted).toBe(false);
    expect(hook.isLoading).toBe(false);
    expect(hook.report.total).toBe(3);
  });

  it('cambiar las fechas no consulta; Consultar lo hace una vez', async () => {
    render();
    await settle();

    hook.setDate('from', '2026-12-01');
    render();
    hook.setDate('to', '2026-12-14');
    await vi.runAllTimersAsync();
    render();
    expect(calls()).toHaveLength(1);

    submit();
    render();
    await settle();
    expect(calls()).toHaveLength(2);
    expect(calls()[1][0]).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-14',
    });
  });

  it('un periodo mal escrito no consulta', async () => {
    render();
    await settle();

    hook.setDate('to', '2026-12-01');
    render();
    submit();
    render();
    await settle();

    expect(hook.rangeError).toContain('anterior');
    expect(calls()).toHaveLength(1);
  });

  it('un periodo con fechas futuras no consulta', async () => {
    render();
    await settle();

    hook.setDate('to', '2027-01-01');
    render();
    submit();
    render();
    await settle();

    expect(hook.rangeError).toBe('El periodo no puede incluir fechas futuras.');
    expect(calls()).toHaveLength(1);
  });

  it('descarta la respuesta del periodo anterior si llega tarde', async () => {
    let answerOld;
    getNotificationTraceability
      .mockReturnValueOnce(new Promise((resolve) => (answerOld = resolve)))
      .mockResolvedValueOnce(response(9, '2026-12-01'));
    render();
    await vi.runAllTimersAsync();

    hook.setDate('from', '2026-12-01');
    render();
    submit();
    render();
    await settle();
    expect(calls()[0][0].signal.aborted).toBe(true);
    expect(hook.report.total).toBe(9);

    answerOld(response(1));
    await settle();
    expect(hook.report.total).toBe(9);
  });

  it('reintenta el mismo periodo con una sola petición', async () => {
    const error = { codigo: 'SIN_CONEXION', reintentable: true };
    getNotificationTraceability.mockRejectedValueOnce(error);
    render();
    await settle();
    expect(hook).toMatchObject({ isLoading: false, report: null, error });

    hook.retry();
    render();
    expect(hook).toMatchObject({ isLoading: true, error: null });
    await settle();

    expect(calls()).toHaveLength(2);
    expect(calls()[1][0]).toMatchObject({
      from: '2026-12-18',
      to: '2026-12-31',
    });
    expect(hook.report.total).toBe(3);
  });
});
