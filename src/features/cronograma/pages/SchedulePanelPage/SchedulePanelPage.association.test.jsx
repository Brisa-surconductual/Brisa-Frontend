import { beforeEach, describe, expect, it, vi } from 'vitest';

import { findAll, renderDirect } from '../../test-utils/directRender.js';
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
