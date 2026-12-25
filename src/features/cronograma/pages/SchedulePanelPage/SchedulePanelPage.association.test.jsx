import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { findAll, hookStub, renderDirect, textOf } from '../../test-utils/directRender.js';
import { getUnitTemporalByShulde } from '../../api/unidadTemporal/getUnitTemporalByShulde';
import { listSchedule } from '../../api/cronograma/listSchedule.jsx';
import { PanelNotice } from '../../components/PanelNotice/index.js';
import { ScheduleActivationAction } from '../../components/ScheduleActivationAction/ScheduleActivationAction.jsx';
import { TemporalUnitList } from '../../components/TemporalUnitList/TemporalUnitList.jsx';
import { SchedulePanelPage } from './SchedulePanelPage.jsx';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/directRender.js')).mockReact(
    await importOriginal(),
  ));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: '/app/administrativo/cronograma/qa-1/panel', state: null }),
  useParams: () => ({ idSchedule: 'qa-1' }),
}));

vi.mock('../../api/unidadTemporal/getUnitTemporalByShulde', () => ({
  getUnitTemporalByShulde: vi.fn(),
}));

vi.mock('../../api/cronograma/listSchedule.jsx', () => ({
  listSchedule: vi.fn(),
}));

// Índices de useState en SchedulePanelPage.
const S = Object.freeze({
  schedule: 0,
  units: 2,
  isLoading: 3,
  loadError: 4,
});

const UNIT = Object.freeze({
  idUnidadTemporal: 'u/1',
  nombreUnidadTemporal: 'Semana QA',
  orden: 1,
  fechaInicio: '2026-11-02T00:00:00.000Z',
  fechaFin: '2026-11-08T00:00:00.000Z',
  status: 'BLOQUEADA',
});

const ACTIVE_LOCK = 'El cronograma está activo. La programación es de solo lectura.';

function renderPanel({ estado, isLoading = false, loadError = '' } = {}) {
  const tree = renderDirect(SchedulePanelPage, {
    [S.schedule]: { idCronograma: 'qa-1', nombreCronograma: 'Cronograma QA', estado },
    [S.units]: [UNIT],
    [S.isLoading]: isLoading,
    [S.loadError]: loadError,
  });

  return findAll(tree, (el) => el.type === TemporalUnitList)[0];
}

beforeEach(() => mocks.navigate.mockReset());

describe('Panel del cronograma · asociar contenido', () => {
  it('inactivo: la acción queda habilitada', () =>
    expect(renderPanel({ estado: 'INACTIVO' }).props.associationLockedReason).toBeNull());

  it('inactivo: navega con scheduleId y unitId reales y conserva la unidad', () => {
    renderPanel({ estado: 'INACTIVO' }).props.onAssociateContent(UNIT);

    expect(mocks.navigate).toHaveBeenCalledWith(
      '/app/administrativo/cronograma/qa-1/unidades/u%2F1/contenido',
      { state: { unit: UNIT } },
    );
  });

  it('activo: bloqueada con explicación y sin navegación', () => {
    const list = renderPanel({ estado: 'ACTIVO' });

    expect(list.props.associationLockedReason).toBe(ACTIVE_LOCK);
    list.props.onAssociateContent(UNIT);
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it.each([
    ['estado desconocido', { estado: undefined }],
    ['estado no reconocido', { estado: 'ARCHIVADO' }],
    ['error de carga', { estado: 'INACTIVO', loadError: 'No pudimos actualizar el cronograma.' }],
  ])('%s: no permite asociar', (_caso, options) => {
    const list = renderPanel(options);

    expect(list.props.associationLockedReason).toMatch(/no está disponible|solo lectura/);
    list.props.onAssociateContent(UNIT);
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('mientras carga no hay tarjetas operativas', () =>
    expect(renderPanel({ estado: 'INACTIVO', isLoading: true })).toBeUndefined());

  it('la decisión no depende del estado temporal de la unidad', () => {
    renderPanel({ estado: 'INACTIVO' }).props.onAssociateContent({ ...UNIT, status: 'COMPLETADA' });
    expect(mocks.navigate).toHaveBeenCalledTimes(1);
  });
});

describe('Panel del cronograma · contador de contenidos', () => {
  const SCHEDULE = { idCronograma: 'qa-1', nombreCronograma: 'Cronograma QA', estado: 'INACTIVO' };

  // Simula montar el panel (al entrar o al volver de asociar) y ejecutar su carga.
  async function mountAndLoad() {
    renderDirect(SchedulePanelPage, {});
    const [load] = hookStub.effects;
    load();
    await vi.waitFor(() =>
      expect(hookStub.setters[S.isLoading]).toHaveBeenLastCalledWith(false),
    );
    return hookStub.setters;
  }

  beforeEach(() => {
    vi.mocked(getUnitTemporalByShulde).mockReset();
    vi.mocked(listSchedule).mockReset().mockResolvedValue([SCHEDULE]);
  });

  it('conserva el contador de cada unidad tal como llega del backend', async () => {
    vi.mocked(getUnitTemporalByShulde).mockResolvedValue({
      data: [
        { ...UNIT, idUnidadTemporal: 'u-1', orden: 1, cantidadContenidosAsociados: 2 },
        { ...UNIT, idUnidadTemporal: 'u-2', orden: 2, cantidadContenidosAsociados: 0 },
      ],
    });

    const setters = await mountAndLoad();
    const units = setters[S.units].mock.calls.at(-1)[0];

    expect(units.map((u) => [u.idUnidadTemporal, u.cantidadContenidosAsociados])).toEqual([
      ['u-1', 2],
      ['u-2', 0],
    ]);
  });

  it('al volver tras asociar o desvincular, la nueva carga trae el contador actual', async () => {
    vi.mocked(getUnitTemporalByShulde)
      .mockResolvedValueOnce({ data: [{ ...UNIT, cantidadContenidosAsociados: 1 }] })
      .mockResolvedValueOnce({ data: [{ ...UNIT, cantidadContenidosAsociados: 2 }] })
      .mockResolvedValueOnce({ data: [{ ...UNIT, cantidadContenidosAsociados: 0 }] });

    const counts = [];
    for (let visit = 0; visit < 3; visit += 1) {
      const setters = await mountAndLoad();
      counts.push(setters[S.units].mock.calls.at(-1)[0][0].cantidadContenidosAsociados);
    }

    expect(counts).toEqual([1, 2, 0]);
    expect(getUnitTemporalByShulde).toHaveBeenCalledTimes(3);
    expect(getUnitTemporalByShulde).toHaveBeenCalledWith('qa-1');
  });

  it.each([
    ['5xx', toApiError({ response: { status: 500 } })],
    ['sin conexión', toApiError(new Error('Network Error'))],
  ])('si la consulta falla no publica unidades ni contadores: %s', async (_caso, error) => {
    vi.mocked(getUnitTemporalByShulde).mockRejectedValue(error);

    const setters = await mountAndLoad();

    expect(setters[S.units]).not.toHaveBeenCalled();
    expect(setters[S.loadError]).toHaveBeenLastCalledWith(
      'No pudimos actualizar el cronograma. Recarga la página para reintentar.',
    );
  });
});

describe('Panel del cronograma · fallos de carga', () => {
  it.each([
    ['401', () => Promise.reject(toApiError({ response: { status: 401 } })), 'Tu sesión terminó. Inicia sesión nuevamente.'],
    // El panel no muestra el texto del error local «No se encontró el cronograma.».
    ['cronograma inexistente', () => Promise.resolve([]), 'No pudimos actualizar el cronograma. Recarga la página para reintentar.'],
  ])('%s', async (_caso, responder, esperado) => {
    vi.mocked(listSchedule).mockReset().mockImplementation(responder);
    renderDirect(SchedulePanelPage, {});
    hookStub.effects[0]();
    await vi.waitFor(() =>
      expect(hookStub.setters[S.isLoading]).toHaveBeenLastCalledWith(false),
    );

    expect(hookStub.setters[S.loadError]).toHaveBeenLastCalledWith(esperado);
    expect(hookStub.setters[S.units]).not.toHaveBeenCalled();
  });
});

describe('Panel del cronograma · unidades continuas', () => {
  const WEEK_2 = Object.freeze({
    ...UNIT,
    idUnidadTemporal: 'u-2',
    nombreUnidadTemporal: 'Semana 2',
    orden: 2,
  });

  function renderWith(units, estado = 'INACTIVO') {
    return renderDirect(SchedulePanelPage, {
      [S.schedule]: { idCronograma: 'qa-1', nombreCronograma: 'Cronograma QA', estado },
      [S.units]: units,
      [S.isLoading]: false,
      [S.loadError]: '',
    });
  }

  const gapNotice = (tree) =>
    findAll(tree, (el) => el.type === PanelNotice && el.props.title === 'Hay días sin unidad entre las unidades')[0];
  const activation = (tree) => findAll(tree, (el) => el.type === ScheduleActivationAction)[0];

  it('con días libres entre unidades lo explica con nombres y fechas y no deja activar', () => {
    const tree = renderWith([
      UNIT,
      { ...WEEK_2, fechaInicio: '2026-11-12T00:00:00.000Z', fechaFin: '2026-11-18T00:00:00.000Z' },
    ]);

    expect(textOf(gapNotice(tree))).toContain(
      'Entre «Semana QA» (termina el 2026-11-08) y «Semana 2» (empieza el 2026-11-12) quedan 3 días sin unidad.',
    );
    expect(activation(tree).props.disabled).toBe(true);
  });

  it('con unidades continuas no avisa y deja activar', () => {
    const tree = renderWith([
      UNIT,
      { ...WEEK_2, fechaInicio: '2026-11-09T00:00:00.000Z', fechaFin: '2026-11-15T00:00:00.000Z' },
    ]);

    expect(gapNotice(tree)).toBeUndefined();
    expect(activation(tree).props.disabled).toBe(false);
  });

  it('al crear una unidad propone como inicio el día siguiente al último fin', () => {
    mocks.navigate.mockReset();
    const tree = renderWith([UNIT]);
    const create = findAll(tree, (el) => el.props?.onClick && textOf(el).includes('Crear unidad temporal'))[0];

    create.props.onClick();

    expect(mocks.navigate).toHaveBeenCalledWith(
      '/app/administrativo/cronograma/qa-1/crear-unidad',
      { state: expect.objectContaining({ suggestedStartDate: '2026-11-09' }) },
    );
  });
});
