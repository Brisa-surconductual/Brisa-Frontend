import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button } from '@/shared/components/ui/Button/index.js';
import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';

import {
  findAll,
  findByText,
  hookStub,
  renderDirect,
} from '../../test-utils/directRender.js';
import { AssociateContentForm } from '../../components/AssociateContentForm/AssociateContentForm.jsx';
import { classifyCatalogForSchedule } from '../../utils/catalogForSchedule.js';
import { ScheduledContentAvailabilityForm } from '../../components/ScheduledContentAvailabilityForm/ScheduledContentAvailabilityForm.jsx';
import { AssociateContentPage } from './AssociateContentPage.jsx';
import { getUnitTemporalByShulde } from '@/features/cronograma/api/unidadTemporal/getUnitTemporalByShulde.jsx';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  asociar: vi.fn(),
  actualizar: vi.fn(),
  eliminar: vi.fn(),
  catalogo: vi.fn(),
  contenidos: vi.fn(),
  associateOptions: null,
  availabilityOptions: null,
  loadAvailability: vi.fn(),
  clearAssociationForm: vi.fn(),
  resetAvailability: vi.fn(),
}));

vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/directRender.js')).mockReact(
    await importOriginal(),
  ));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mocks.navigate,
  useParams: () => ({ scheduleId: 'qa-1', unitId: 'u-1' }),
}));

vi.mock('@/features/cronograma/api/contenidoUnidadTemporal/asociarContenidoUnidadTemporal.jsx', () => ({
  asociarContenidoUnidadTemporal: (...args) => mocks.asociar(...args),
}));
vi.mock('@/features/cronograma/api/contenidoUnidadTemporal/actualizarDisponibilidadContenido.jsx', () => ({
  actualizarDisponibilidadContenido: (...args) => mocks.actualizar(...args),
}));
vi.mock('@/features/cronograma/api/contenidoUnidadTemporal/eliminarAsociacionContenidoUnidadTemporal.jsx', () => ({
  eliminarAsociacionContenidoUnidadTemporal: (...args) => mocks.eliminar(...args),
}));
vi.mock('@/features/cronograma/api/contenido/obtenerCatalogoContenidos.jsx', () => ({
  obtenerCatalogoContenidos: (...args) => mocks.catalogo(...args),
}));
vi.mock('@/features/cronograma/api/contenidoUnidadTemporal/obtenerContenidosUnidadTemporal.jsx', () => ({
  obtenerContenidosUnidadTemporal: (...args) => mocks.contenidos(...args),
}));
vi.mock('@/features/cronograma/api/unidadTemporal/getUnitTemporalByShulde.jsx', () => ({
  getUnitTemporalByShulde: vi.fn(),
}));

// Los hooks de formulario entregan sus envíos: se capturan.
vi.mock('./hooks/useAssociateContentForm.js', () => ({
  useAssociateContentForm: (options) => {
    mocks.associateOptions = options;
    return {
      form: { contentId: '', availableFrom: '', availableUntil: '' },
      errors: {},
      isSubmitting: false,
      handleChange: vi.fn(),
      handleSubmit: vi.fn(),
      clearAssociationForm: mocks.clearAssociationForm,
    };
  },
}));
vi.mock('./hooks/useScheduledContentAvailabilityForm.js', () => ({
  useScheduledContentAvailabilityForm: (options) => {
    mocks.availabilityOptions = options;
    return {
      form: { associationId: '', availableFrom: '', availableUntil: '' },
      errors: {},
      handleChange: vi.fn(),
      handleSubmit: vi.fn(),
      loadAvailability: mocks.loadAvailability,
      resetForm: mocks.resetAvailability,
    };
  },
}));

const UNIT = Object.freeze({
  id: 'u-1',
  name: 'Semana QA',
  order: 1,
  startDate: '2026-11-02T00:00:00.000Z',
  endDate: '2026-11-30T00:00:00.000Z',
  status: 'BLOQUEADA',
});

// Forma ya transformada por mapCatalogContentForSchedule para el cronograma qa-1.
const item = (id, title, extra) => ({
  id, title, type: 'INFORMATIVO', associated: false, ready: true,
  contractValid: true, usedInSchedule: false, ...extra,
});
const CATALOG = Object.freeze([
  item('c-libre', 'Libre y listo'),
  item('c-pendiente', 'Sin recursos', { ready: false }),
  item('c-asociado', 'Asociado en otra unidad', { associated: true, usedInSchedule: true }),
  item('c-otro-cronograma', 'Usado en otro cronograma', { associated: true }),
  item('c-programado', 'Programado aquí', { type: 'ACTIVIDAD', associated: true, usedInSchedule: true }),
  item('c-activo', 'Activo aquí', { associated: true, usedInSchedule: true }),
]);

const SCHEDULED = Object.freeze([
  { id: 'a-2', contentId: 'c-activo', temporalUnitId: 'u-1', order: 2, availableFrom: '2026-11-03T08:00', availableUntil: '2026-11-04T08:00', status: 'ACTIVO' },
  { id: 'a-1', contentId: 'c-programado', temporalUnitId: 'u-1', order: 1, availableFrom: '2026-11-10T08:00', availableUntil: '2026-11-11T08:00', status: 'PROGRAMADO' },
]);

// Índices de useState en AssociateContentPage.
const S = Object.freeze({
  catalog: 0,
  units: 1,
  scheduled: 2,
  loading: 3,
  loadError: 4,
  success: 5,
  editable: 6,
  editing: 7,
  pendingDelete: 8,
});

const loaded = (extra = {}) => ({
  [S.catalog]: CATALOG,
  [S.units]: [UNIT],
  [S.scheduled]: SCHEDULED,
  [S.loading]: false,
  [S.editable]: true,
  ...extra,
});

const render = (values) => renderDirect(AssociateContentPage, values);
const buttons = (tree, text) => findByText(tree, text, Button);

beforeEach(() => {
  Object.values(mocks).forEach((value) => value?.mockReset?.());
});

describe('Asociar contenidos', () => {
  it('CP-15 ofrece los listos libres en este cronograma, incluidos los de otros cronogramas', () => {
    const tree = render(loaded());
    const [form] = findAll(tree, (el) => el.type === AssociateContentForm);

    expect(form.props.contentOptions).toEqual([
      { value: 'c-libre', label: 'Libre y listo' },
      { value: 'c-otro-cronograma', label: 'Usado en otro cronograma' },
    ]);
  });

  it('CP-15 lo programado en este cronograma (cualquier unidad) no se ofrece ni pide recursos', () => {
    const html = renderToStaticMarkup(render(loaded()));
    const [form] = findAll(render(loaded()), (el) => el.type === AssociateContentForm);
    const values = form.props.contentOptions.map((option) => option.value);

    expect(values).not.toContain('c-asociado');
    expect(html).not.toContain('Completar recursos de Asociado en otra unidad');
    expect(html).toContain('Completar recursos de Sin recursos');
  });

  it('CP-15 un contenido incompleto no se ofrece aunque sea de otro cronograma', () => {
    const tree = render(loaded({
      [S.catalog]: [item('c-x', 'Incompleto ajeno', { associated: true, ready: false })],
    }));
    const [form] = findAll(tree, (el) => el.type === AssociateContentForm);

    expect(form.props.contentOptions).toEqual([]);
    expect(buttons(tree, 'Completar recursos de Incompleto ajeno')).toHaveLength(1);
    expect(form.props.contentHint).toBe(
      'Hay contenidos pendientes de recursos. Complétalos antes de asociarlos.',
    );
  });

  it('CP-15 contrato incompleto: no ofrece el contenido y lo explica', () => {
    const tree = render(loaded({
      [S.catalog]: [item('c-raro', 'Sin contrato', { contractValid: false, usedInSchedule: null })],
    }));
    const [form] = findAll(tree, (el) => el.type === AssociateContentForm);
    const html = renderToStaticMarkup(tree);

    expect(form.props.contentOptions).toEqual([]);
    expect(form.props.contentHint).toMatch(/No pudimos verificar/);
    expect(html).toMatch(/role="status"[\s\S]*no indicó si están listos/);
    expect(html).not.toContain('pendientes de recursos');
  });

  it('CP-15 todo lo listo ya está en este cronograma: lo dice sin culpar a los recursos', () => {
    const tree = render(loaded({
      [S.catalog]: [item('c-asociado', 'Asociado', { associated: true, usedInSchedule: true })],
    }));
    const [form] = findAll(tree, (el) => el.type === AssociateContentForm);

    expect(form.props.contentHint).toMatch(/ya están programados en este cronograma/);
    expect(renderToStaticMarkup(tree)).not.toContain('no indicó si están listos');
  });

  it('CP-15 los contenidos sin recursos llevan a completarlos', () => {
    const tree = render(loaded());
    const [complete] = buttons(tree, 'Completar recursos de Sin recursos');

    complete.props.onClick();
    expect(mocks.navigate).toHaveBeenCalledWith(
      '/app/administrativo/cronograma/contenidos/c-pendiente/recursos',
      {
        state: {
          creationFlow: true,
          returnToAssociation: { scheduleId: 'qa-1', unitId: 'u-1' },
        },
      },
    );
  });

  it('CP-15 asociar convierte las fechas a ISO y conserva el payload', async () => {
    mocks.asociar.mockResolvedValue({});
    mocks.catalogo.mockResolvedValue([]);
    mocks.contenidos.mockResolvedValue({ contenidos: [] });
    render(loaded());

    await mocks.associateOptions.onValidSubmit({
      contentId: 'c-libre',
      availableFrom: '2026-11-05T08:00',
      availableUntil: '2026-11-06T18:30',
    });

    expect(mocks.asociar).toHaveBeenCalledWith({
      contentId: 'c-libre',
      temporalUnitId: 'u-1',
      availableFrom: new Date('2026-11-05T08:00').toISOString(),
      availableUntil: new Date('2026-11-06T18:30').toISOString(),
    });
    expect(mocks.clearAssociationForm).toHaveBeenCalled();
    expect(hookStub.setters[S.success]).toHaveBeenCalledWith(
      'Contenido asociado correctamente a esta unidad temporal.',
    );
  });

  it('CP-15 el formulario recibe la unidad para validar el rango', () => {
    const tree = render(loaded());

    expect(mocks.associateOptions.unit).toEqual(UNIT);
    const [form] = findAll(tree, (el) => el.type === AssociateContentForm);
    expect(form.props.unit.id).toBe('u-1');
  });

  it('CP-15 el orden de los contenidos asociados se conserva', () => {
    const html = renderToStaticMarkup(render(loaded()));

    expect(html.indexOf('Programado aquí')).toBeLessThan(html.indexOf('Activo aquí'));
  });

  it('CP-16 solo el contenido programado se puede editar', () => {
    const tree = render(loaded());
    const [edit, ...rest] = buttons(tree, 'Editar disponibilidad');

    expect(rest).toHaveLength(0);
    edit.props.onClick();
    expect(mocks.loadAvailability).toHaveBeenCalledWith({
      associationId: 'a-1',
      availableFrom: '2026-11-10T08:00',
      availableUntil: '2026-11-11T08:00',
    });
    expect(hookStub.setters[S.editing]).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a-1', contentTitle: 'Programado aquí', temporalUnitName: 'Semana QA' }),
    );
  });

  it('CP-16 guardar disponibilidad conserva la transformación a ISO', async () => {
    mocks.actualizar.mockResolvedValue({});
    mocks.catalogo.mockResolvedValue([]);
    mocks.contenidos.mockResolvedValue({ contenidos: [] });
    render(loaded());

    await mocks.availabilityOptions.onValidSubmit({
      associationId: 'a-1',
      availableFrom: '2026-11-10T09:00',
      availableUntil: '2026-11-11T09:00',
    });

    expect(mocks.actualizar).toHaveBeenCalledWith({
      associationId: 'a-1',
      availableFrom: new Date('2026-11-10T09:00').toISOString(),
      availableUntil: new Date('2026-11-11T09:00').toISOString(),
    });
    expect(mocks.resetAvailability).toHaveBeenCalled();
    expect(hookStub.setters[S.editing]).toHaveBeenCalledWith(null);
  });

  it('CP-16 el formulario de disponibilidad muestra el contenido editado', () => {
    const editing = { ...SCHEDULED[1], contentTitle: 'Programado aquí', temporalUnitName: 'Semana QA' };
    const tree = render(loaded({ [S.editing]: editing }));
    const [form] = findAll(tree, (el) => el.type === ScheduledContentAvailabilityForm);

    expect(form.props.contentTitle).toBe('Programado aquí');
    expect(form.props.temporalUnitName).toBe('Semana QA');

    const html = renderToStaticMarkup(
      <ScheduledContentAvailabilityForm form={{ availableFrom: '', availableUntil: '' }} contentTitle="Programado aquí" />,
    );
    expect(html).toMatch(/id="scheduled-content-available-from"/);
    expect(html).toMatch(/type="datetime-local"/);
  });

  it('CP-17 desvincular exige confirmación', async () => {
    const tree = render(loaded());
    const [unlink] = buttons(tree, 'Desvincular');

    unlink.props.onClick();
    expect(hookStub.setters[S.pendingDelete]).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a-1', contentTitle: 'Programado aquí' }),
    );
    expect(mocks.eliminar).not.toHaveBeenCalled();

    mocks.eliminar.mockResolvedValue({});
    mocks.catalogo.mockResolvedValue([]);
    mocks.contenidos.mockResolvedValue({ contenidos: [] });
    const pending = { ...SCHEDULED[1], contentTitle: 'Programado aquí', temporalUnitName: 'Semana QA' };
    const open = render(loaded({ [S.pendingDelete]: pending }));
    const [confirm] = findAll(open, (el) => el.type === ConfirmationDialog);

    expect(confirm.props.open).toBe(true);
    expect(confirm.props.description).toContain('"Programado aquí" de Semana QA');
    await confirm.props.onConfirm();
    expect(mocks.eliminar).toHaveBeenCalledWith('a-1');
  });

  it('CP-18 un cronograma activo queda en solo lectura', async () => {
    const tree = render(loaded({ [S.editable]: false }));
    const html = renderToStaticMarkup(tree);

    expect(findAll(tree, (el) => el.type === AssociateContentForm)).toHaveLength(0);
    expect(buttons(tree, 'Editar disponibilidad')).toHaveLength(0);
    expect(buttons(tree, 'Desvincular')).toHaveLength(0);
    expect(buttons(tree, 'Completar recursos')).toHaveLength(0);
    expect(html).toContain('Cronograma activo · solo lectura');
    expect(html).toContain('Solo lectura');

    await mocks.associateOptions.onValidSubmit({ contentId: 'c-libre', availableFrom: 'x', availableUntil: 'y' });
    expect(mocks.asociar).not.toHaveBeenCalled();
    expect(hookStub.setters[S.loadError]).toHaveBeenCalledWith(
      'El cronograma está activo. La programación es de solo lectura.',
    );
  });

  // Respuesta cruda del backend (contrato del catálogo restaurado).
  const raw = (idContenido, extra) => ({
    idContenido,
    nombre: idContenido,
    tipoContenido: 'INFORMATIVO',
    asociado: false,
    idAsociasionUnidadTemporalContenido: null,
    listoParaProgramar: true,
    cantidadRecursos: 1,
    idsCronogramasAsociados: [],
    ...extra,
  });
  const catalogFromSetter = () =>
    hookStub.setters[S.catalog].mock.calls.at(-1)[0];

  it('CP-15 la carga inicial decide la disponibilidad por cronograma', async () => {
    mocks.catalogo.mockResolvedValue([
      raw('libre'),
      raw('ajeno', { asociado: true, idsCronogramasAsociados: ['otro'] }),
      raw('propio', { asociado: true, idsCronogramasAsociados: ['otro', 'qa-1'] }),
      raw('sin-lista', { asociado: false, idsCronogramasAsociados: undefined }),
      raw('sin-listo', { listoParaProgramar: undefined }),
    ]);
    mocks.contenidos.mockResolvedValue({ estadoCronograma: 'INACTIVO', contenidos: [] });
    vi.mocked(getUnitTemporalByShulde).mockResolvedValue({ data: [] });
    render({});
    hookStub.effects[0]();

    await vi.waitFor(() =>
      expect(hookStub.setters[S.loading]).toHaveBeenLastCalledWith(false),
    );
    const catalog = catalogFromSetter();
    const { available, unverifiable } = classifyCatalogForSchedule(catalog);

    expect(available.map((c) => c.id)).toEqual(['libre', 'ajeno']);
    expect(unverifiable.map((c) => c.id)).toEqual(['sin-lista', 'sin-listo']);
    expect(catalog.find((c) => c.id === 'propio').usedInSchedule).toBe(true);
  });

  it('CP-15 tras asociar, la recarga del catálogo retira el contenido de este cronograma', async () => {
    mocks.asociar.mockResolvedValue({});
    mocks.catalogo.mockResolvedValue([
      raw('c-libre', { asociado: true, idsCronogramasAsociados: ['qa-1'] }),
    ]);
    mocks.contenidos.mockResolvedValue({ contenidos: [] });
    render(loaded());

    await mocks.associateOptions.onValidSubmit({
      contentId: 'c-libre',
      availableFrom: '2026-11-05T08:00',
      availableUntil: '2026-11-06T18:30',
    });

    expect(mocks.catalogo).toHaveBeenCalledTimes(1);
    expect(catalogFromSetter()).toEqual([
      expect.objectContaining({ id: 'c-libre', usedInSchedule: true, ready: true }),
    ]);
  });

  it.each([
    [409, 'Un contenido no puede estar asociado a más de una unidad temporal dentro del mismo cronograma.'],
    [422, 'El contenido debe tener recursos listos antes de programarse.'],
  ])('CP-15 el rechazo %i se muestra con el mensaje del backend y no refresca', async (status, message) => {
    mocks.asociar.mockRejectedValue({ response: { status, data: { message } } });
    render(loaded());

    await mocks.associateOptions.onValidSubmit({
      contentId: 'c-libre',
      availableFrom: '2026-11-05T08:00',
      availableUntil: '2026-11-06T18:30',
    });

    expect(hookStub.setters[S.loadError]).toHaveBeenCalledWith(message);
    expect(mocks.catalogo).not.toHaveBeenCalled();
  });

  it('CP-15 el rechazo del backend se muestra tal cual en role="alert"', async () => {
    const message = 'La disponibilidad se solapa con otra asociación existente.';
    mocks.asociar.mockRejectedValue({ response: { status: 409, data: { message } } });
    render(loaded());

    await mocks.associateOptions.onValidSubmit({
      contentId: 'c-libre',
      availableFrom: '2026-11-05T08:00',
      availableUntil: '2026-11-06T18:30',
    });

    expect(hookStub.setters[S.loadError]).toHaveBeenCalledWith(message);
    expect(mocks.clearAssociationForm).not.toHaveBeenCalled();
    expect(
      renderToStaticMarkup(render(loaded({ [S.loadError]: message }))),
    ).toMatch(/role="alert"[\s\S]*La disponibilidad se solapa con otra asociación existente\./);
  });

  it('CP-19 carga, error, unidad inexistente y vacío se distinguen', () => {
    const loading = renderToStaticMarkup(render({}));
    const error = renderToStaticMarkup(
      render({ [S.loading]: false, [S.loadError]: 'No pudimos cargar la información de la unidad y sus contenidos.' }),
    );
    const empty = renderToStaticMarkup(render(loaded({ [S.scheduled]: [] })));

    expect(loading).toMatch(/role="status"[^>]*>Cargando contenidos de la unidad/);
    expect(error).toMatch(/role="alert"[\s\S]*No pudimos cargar la información/);
    expect(error).toContain('Unidad temporal no encontrada');
    expect(empty).toContain('Esta unidad temporal todavía no tiene contenido programado.');
  });

  it('CP-21 un solo h1 y sin <main>', () => {
    const html = renderToStaticMarkup(render(loaded()));

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain('<main');
    expect(html).toContain('Programación editable');
  });
});
