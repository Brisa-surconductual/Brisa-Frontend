import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { hookStub, renderDirect } from '../../test-utils/directRender.js';
import { UnitHistoryPage } from './UnitHistoryPage.jsx';
import { useUnitHistorySelection } from './hooks/useUnitHistorySelection.js';

const mocks = vi.hoisted(() => ({ units: vi.fn(), navigate: vi.fn() }));
vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/directRender.js')).mockReact(await importOriginal()),
);
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mocks.navigate,
  useParams: () => ({ scheduleId: 's-1', unitId: 'u-1' }),
}));
vi.mock('../../api/unidadTemporal/getUnitTemporalByShulde.jsx', () => ({
  getUnitTemporalByShulde: (...args) => mocks.units(...args),
}));

const UNIT = { idUnidadTemporal: 'u-1', nombreUnidadTemporal: 'Semana 1', tiene_historia: true };
const selection = (unit, error = '') => ({ key: 's-1/u-1', loading: false, unit, error });
const markup = (values) => renderToStaticMarkup(renderDirect(UnitHistoryPage, values));

beforeEach(() => {
  mocks.units.mockReset();
  mocks.navigate.mockReset();
});

describe('RF-09: acceso a escribir historia', () => {
  it('consulta el cronograma y selecciona solo la unidad indicada por el enlace', async () => {
    mocks.units.mockResolvedValue({ data: [{ ...UNIT, idUnidadTemporal: 'otra' }, UNIT] });
    renderDirect(() => useUnitHistorySelection('s-1', 'u-1'));
    hookStub.effects[0]();
    await vi.waitFor(() => expect(hookStub.setters[0]).toHaveBeenCalledWith(selection(UNIT)));
    expect(mocks.units).toHaveBeenCalledWith('s-1');
  });

  it('muestra la unidad preseleccionada y comunica que el editor está pendiente', () => {
    const html = markup({ 0: selection(UNIT) });
    expect(html).toContain('Unidad seleccionada');
    expect(html).toContain('Semana 1');
    expect(html).toContain('Editor de capítulos pendiente');
    expect(html).not.toContain('<textarea');
  });

  it('rechaza una unidad desmarcada o ausente en el cronograma', () => {
    expect(markup({ 0: selection({ ...UNIT, tiene_historia: false }) })).toContain('no está marcada');
    expect(markup({ 0: selection(null) })).toContain('no pertenece a este cronograma');
  });

  it('muestra un error de consulta y una carga sin revelar otra selección', () => {
    expect(markup({ 0: selection(null, 'No fue posible consultar la unidad.') })).toContain('No fue posible consultar la unidad.');
    expect(markup({ 0: { ...selection(UNIT), key: 's-1/otra' } })).toContain('Cargando la unidad seleccionada');
  });
});
