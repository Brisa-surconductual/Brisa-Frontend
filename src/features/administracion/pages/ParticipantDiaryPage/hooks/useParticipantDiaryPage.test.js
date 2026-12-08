import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { DIARY_FILTER_ERROR, DIARY_QUERY_STATUS as S } from '../../../types/participantDiary.js';

import { useParticipantDiaryPage } from './useParticipantDiaryPage.js';

/*
 * React mínimo para entorno node que conserva el estado entre renders:
 * cada useState es una celda por orden de llamada; los efectos se guardan
 * con sus dependencias para ejecutarlos a mano. Datos sintéticos.
 */
const react = vi.hoisted(() => ({ cells: [], refs: [], effects: [], index: 0, refIndex: 0 }));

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
  useRef(initial) {
    const i = react.refIndex++;
    if (!(i in react.refs)) react.refs[i] = { current: initial };
    return react.refs[i];
  },
}));

const LOAD_EFFECT = 1;
const CODE = 'P-1A2B3C4D';
const NO_FILTERS = Object.freeze({ startDate: '', endDate: '', emotionCode: '' });

const item = (n) => ({
  id_entrada: `5b0e8c1a-7d2f-4e63-9a1b-0000000000${String(n).padStart(2, '0')}`,
  estado_emocional: 'Ansioso',
  codigo_estado: 'ANSIOSO',
  nivel_deseo_consumo: 2,
  deseo_no_seguro: false,
  fecha_hora_registro: new Date(Date.UTC(2026, 11, 7, 12) - n * 60_000).toISOString(),
  contenido_texto: `Texto sintético ${n}.`,
  conteo_palabras: 3,
});

// Respuesta coherente con lo pedido: `total` entradas, página según offset.
function respond(total, code = CODE) {
  return vi.fn((requested, { params }) => {
    const count = Math.max(0, Math.min(params.limit, total - params.offset));
    return Promise.resolve({
      codigo_participante: code,
      items: Array.from({ length: count }, (_, i) => item(params.offset + i)),
      total,
      offset: params.offset,
      limit: params.limit,
    });
  });
}

const httpError = (status, data = {}) => toApiError({ response: { status, data } });

let source;
let result;

// El hook llega como argumento, como en las demás pruebas de hooks del M08.
function render(args = { participantCode: CODE, source }, hook = useParticipantDiaryPage) {
  react.index = 0;
  react.refIndex = 0;
  react.effects = [];
  result = hook(args);
  return result;
}

const loadEffect = () => react.effects[LOAD_EFFECT];

// Monta el efecto de carga, deja correr el temporizador y re-renderiza.
async function runLoad() {
  const cleanup = loadEffect().effect();
  await vi.runAllTimersAsync();
  render();
  return cleanup;
}

async function mountWith(fetchDiary) {
  source = { fetchDiary };
  render();
  const cleanup = await runLoad();
  return cleanup;
}

beforeEach(() => {
  react.cells = [];
  react.refs = [];
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useParticipantDiaryPage (RF-48, RF-52)', () => {
  it.each(['seg-0001', '0aa349a2-dbea-4d21-b29b-d0bd018ce675', 'privado@example.invalid', null, 'P-1A2B'])(
    'con %s (no es A7) no consulta nada',
    async (participantCode) => {
      const fetchDiary = vi.fn();
      source = { fetchDiary };
      const value = render({ participantCode, source });

      expect(value.status).toBe(S.INVALID_ROUTE);
      expect(loadEffect().effect()).toBeUndefined();
      await vi.runAllTimersAsync();
      expect(fetchDiary).not.toHaveBeenCalled();
    },
  );

  it('al montar consulta una sola vez la primera página sin filtros, con el código normalizado', async () => {
    source = { fetchDiary: respond(3) };
    render({ participantCode: 'p-1a2b3c4d', source });
    expect(result.status).toBe(S.LOADING);
    loadEffect().effect();
    await vi.runAllTimersAsync();
    render({ participantCode: 'p-1a2b3c4d', source });

    expect(source.fetchDiary).toHaveBeenCalledTimes(1);
    expect(source.fetchDiary.mock.calls[0][0]).toBe(CODE);
    expect(source.fetchDiary.mock.calls[0][1].params).toEqual({ offset: 0, limit: 20 });
    expect(result.status).toBe(S.READY);
    expect(result.page.entries).toHaveLength(3);
    expect(result.page.total).toBe(3);
  });

  it('el doble montaje de StrictMode no duplica la consulta auditada', async () => {
    source = { fetchDiary: respond(1) };
    render();

    const first = loadEffect().effect();
    first();
    loadEffect().effect();
    await vi.runAllTimersAsync();

    expect(source.fetchDiary).toHaveBeenCalledTimes(1);
  });

  it('escribir en los filtros no consulta ni cambia las dependencias de la carga', async () => {
    await mountWith(respond(3));
    const deps = loadEffect().deps;

    result.changeDraft('startDate', '2026-12-01');
    render();
    result.changeDraft('endDate', '2026-12-07');
    render();
    result.changeDraft('emotionCode', 'ansi');
    render();

    expect(loadEffect().deps).toEqual(deps);
    expect(loadEffect().deps.every((dep, i) => Object.is(dep, deps[i]))).toBe(true);
    await vi.runAllTimersAsync();
    expect(source.fetchDiary).toHaveBeenCalledTimes(1);
    expect(result.draft).toEqual({ startDate: '2026-12-01', endDate: '2026-12-07', emotionCode: 'ansi' });
    expect(result.appliedFilters).toEqual(NO_FILTERS);
  });

  it.each([
    ['solo fecha inicial', { startDate: '2026-12-01' }, { fecha_inicio: '2026-12-01' }],
    ['solo fecha final', { endDate: '2026-12-07' }, { fecha_fin: '2026-12-07' }],
    ['rango', { startDate: '2026-12-01', endDate: '2026-12-07' }, { fecha_inicio: '2026-12-01', fecha_fin: '2026-12-07' }],
    ['solo estado', { emotionCode: 'triste' }, { codigo_estado: 'TRISTE' }],
    [
      'combinados',
      { startDate: '2026-12-01', endDate: '2026-12-07', emotionCode: 'ANSIOSO' },
      { fecha_inicio: '2026-12-01', fecha_fin: '2026-12-07', codigo_estado: 'ANSIOSO' },
    ],
  ])('aplicar %s: una consulta en offset 0 con esos filtros', async (_, draft, params) => {
    await mountWith(respond(3));

    for (const [field, value] of Object.entries(draft)) {
      result.changeDraft(field, value);
      render();
    }
    result.applyFilters();
    render();
    expect(result.status).toBe(S.LOADING);
    expect(result.page).toBeNull();
    await runLoad();

    expect(source.fetchDiary).toHaveBeenCalledTimes(2);
    expect(source.fetchDiary.mock.calls[1][1].params).toEqual({ offset: 0, limit: 20, ...params });
    expect(result.status).toBe(S.READY);
  });

  it.each([
    ['fecha inválida', { startDate: '2026-02-30' }, { startDate: DIARY_FILTER_ERROR.INVALID_DATE }],
    ['rango invertido', { startDate: '2026-12-08', endDate: '2026-12-07' }, { endDate: DIARY_FILTER_ERROR.INVALID_RANGE }],
    ['código mal formado', { emotionCode: 'ANSIOSO OR 1=1' }, { emotionCode: DIARY_FILTER_ERROR.INVALID_EMOTION_CODE }],
  ])('con %s no llama al endpoint y muestra el error', async (_, draft, errors) => {
    await mountWith(respond(3));
    const deps = loadEffect().deps;

    for (const [field, value] of Object.entries(draft)) {
      result.changeDraft(field, value);
      render();
    }
    result.applyFilters();
    render();

    expect(result.draftErrors).toEqual(errors);
    expect(result.status).toBe(S.READY);
    expect(loadEffect().deps).toEqual(deps);
    await vi.runAllTimersAsync();
    expect(source.fetchDiary).toHaveBeenCalledTimes(1);

    // Corregir el campo borra su error, todavía sin consultar.
    result.changeDraft(Object.keys(errors)[0], '');
    render();
    expect(result.draftErrors).toEqual({});
  });

  it('aplicar los mismos filtros ya mostrados en la primera página no repite la consulta', async () => {
    await mountWith(respond(3));

    result.applyFilters();
    render();
    await vi.runAllTimersAsync();

    expect(result.status).toBe(S.READY);
    expect(source.fetchDiary).toHaveBeenCalledTimes(1);
  });

  it('navega por páginas con offset = (página - 1) × 20 y conserva el total mientras carga', async () => {
    await mountWith(respond(45));
    expect(result.page.entries).toHaveLength(20);

    result.goToPage(3);
    render();
    expect(result.page).toBeNull();
    expect(result.knownTotal).toBe(45);
    expect(result.pageNumber).toBe(3);
    await runLoad();

    expect(source.fetchDiary.mock.calls[1][1].params).toEqual({ offset: 40, limit: 20 });
    expect(result.page.entries).toHaveLength(5);
    expect(result.page.offset).toBe(40);
  });

  it('ignora páginas fuera de rango, la actual y cambios durante la carga', async () => {
    await mountWith(respond(45));

    for (const page of [0, 4, 1, 1.5]) {
      result.goToPage(page);
      render();
    }
    expect(result.status).toBe(S.READY);

    result.goToPage(2);
    render();
    result.goToPage(3);
    result.applyFilters();
    result.retry();
    render();
    await runLoad();

    expect(source.fetchDiary).toHaveBeenCalledTimes(2);
    expect(source.fetchDiary.mock.calls[1][1].params.offset).toBe(20);
  });

  it('cambiar filtros desde una página avanzada vuelve a la primera página', async () => {
    await mountWith(respond(45));
    result.goToPage(3);
    render();
    await runLoad();

    result.changeDraft('emotionCode', 'NEUTRO');
    render();
    result.applyFilters();
    render();
    expect(result.knownTotal).toBeNull();
    expect(result.pageNumber).toBe(1);
    await runLoad();

    expect(source.fetchDiary.mock.calls[2][1].params).toEqual({ offset: 0, limit: 20, codigo_estado: 'NEUTRO' });
  });

  it('limpiar filtros consulta una sola vez la primera página sin filtros', async () => {
    await mountWith(respond(45));
    result.changeDraft('startDate', '2026-12-01');
    render();
    result.applyFilters();
    render();
    await runLoad();
    result.goToPage(2);
    render();
    await runLoad();

    result.clearFilters();
    render();
    result.clearFilters();
    render();
    await runLoad();

    expect(source.fetchDiary).toHaveBeenCalledTimes(4);
    expect(source.fetchDiary.mock.calls[3][1].params).toEqual({ offset: 0, limit: 20 });
    expect(result.draft).toEqual(NO_FILTERS);
    expect(result.appliedFilters).toEqual(NO_FILTERS);
  });

  it('limpiar sin filtros aplicados en la primera página solo vacía el borrador', async () => {
    await mountWith(respond(3));
    result.changeDraft('emotionCode', 'TRISTE');
    render();

    result.clearFilters();
    render();
    await vi.runAllTimersAsync();

    expect(result.draft).toEqual(NO_FILTERS);
    expect(source.fetchDiary).toHaveBeenCalledTimes(1);
  });

  it('un diario vacío y unos filtros sin resultados quedan listos sin entradas', async () => {
    await mountWith(respond(0));
    expect(result.status).toBe(S.READY);
    expect(result.page.entries).toEqual([]);
    expect(result.page.total).toBe(0);
  });

  it.each([
    [httpError(400, { codigo: 'PARAMETRO_INVALIDO', mensaje: 'Parámetros no válidos.' }), S.INVALID_REQUEST, false],
    [httpError(401, {}), S.UNAUTHENTICATED, false],
    [httpError(403, { codigo: 'ACCESO_DENEGADO', mensaje: 'Sin permiso.' }), S.DENIED, false],
    [httpError(404, { codigo: 'PARTICIPANTE_NO_DISPONIBLE', mensaje: 'El participante no está disponible.' }), S.NOT_AVAILABLE, false],
    [httpError(500, { codigo: 'ERROR_REGISTRO_AUDITORIA', mensaje: 'Fallo de bitácora.' }), S.AUDIT_FAILURE, true],
    [httpError(503, { codigo: 'DIARIO_CONSULTA_NO_DISPONIBLE', mensaje: 'No disponible.' }), S.UNAVAILABLE, true],
    [toApiError({}), S.CONNECTION_ERROR, true],
  ])('un error (%#) no deja ninguna entrada, incluida la página anterior', async (error, status, canRetry) => {
    const fetchDiary = respond(45);
    await mountWith(fetchDiary);
    expect(result.page.entries).toHaveLength(20);

    fetchDiary.mockRejectedValueOnce(error);
    result.goToPage(2);
    render();
    await runLoad();

    expect(result.status).toBe(status);
    expect(result.page).toBeNull();
    expect(result.error).toEqual({ status, message: error.mensaje, canRetry });
    // Sin reintentos automáticos.
    await vi.runAllTimersAsync();
    expect(fetchDiary).toHaveBeenCalledTimes(2);
  });

  it('reintentar es manual y repite la misma consulta una vez', async () => {
    const fetchDiary = vi.fn().mockRejectedValueOnce(httpError(500, { codigo: 'ERROR_REGISTRO_AUDITORIA' }));
    fetchDiary.mockImplementation(respond(2));
    await mountWith(fetchDiary);
    expect(result.status).toBe(S.AUDIT_FAILURE);

    result.retry();
    render();
    expect(result.status).toBe(S.LOADING);
    await runLoad();

    expect(fetchDiary).toHaveBeenCalledTimes(2);
    expect(fetchDiary.mock.calls[1][1].params).toEqual(fetchDiary.mock.calls[0][1].params);
    expect(result.status).toBe(S.READY);
  });

  it.each([
    ['de otro participante', respond(2, 'P-FFFFFFFF')],
    ['malformada', vi.fn().mockResolvedValue({ codigo_participante: CODE, items: 'x', total: 1, offset: 0, limit: 20 })],
  ])('una respuesta %s no muestra nada', async (_, fetchDiary) => {
    await mountWith(fetchDiary);

    expect(result.status).toBe(S.INVALID_RESPONSE);
    expect(result.page).toBeNull();
    expect(result.error.canRetry).toBe(true);
  });

  it('ignora la respuesta tardía de una consulta ya sustituida', async () => {
    let resolveFirst;
    const fetchDiary = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockImplementation(respond(1));
    source = { fetchDiary };
    render();
    const firstCleanup = loadEffect().effect();
    await vi.runAllTimersAsync();

    result.changeDraft('emotionCode', 'TRISTE');
    render();
    result.applyFilters();
    render();
    firstCleanup();
    await runLoad();
    expect(result.status).toBe(S.READY);
    const shown = result.page;

    resolveFirst({ codigo_participante: CODE, items: [item(9)], total: 99, offset: 0, limit: 20 });
    await vi.runAllTimersAsync();
    render();

    expect(result.page).toBe(shown);
    expect(result.page.total).toBe(1);
    expect(fetchDiary.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it('ignora una respuesta que llega tras desmontar (cambio de participante)', async () => {
    let resolveLate;
    source = { fetchDiary: vi.fn(() => new Promise((resolve) => (resolveLate = resolve))) };
    render();
    const cleanup = loadEffect().effect();
    await vi.runAllTimersAsync();
    cleanup();

    resolveLate({ codigo_participante: CODE, items: [item(1)], total: 1, offset: 0, limit: 20 });
    await vi.runAllTimersAsync();
    render();

    expect(result.status).toBe(S.LOADING);
    expect(result.page).toBeNull();
  });

  it('no guarda contenido en almacenamiento ni lo escribe en consola', async () => {
    const storage = () => ({ getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn(), clear: vi.fn() });
    const local = storage();
    const session = storage();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);
    const logs = ['log', 'info', 'warn', 'error', 'debug'].map((method) => vi.spyOn(console, method));

    await mountWith(respond(3));
    result.goToPage(1);
    result.changeDraft('emotionCode', 'NEUTRO');
    render();
    result.applyFilters();
    render();
    await runLoad();

    for (const store of [local, session]) expect(store.setItem).not.toHaveBeenCalled();
    for (const spy of logs) expect(spy).not.toHaveBeenCalled();
  });
});
