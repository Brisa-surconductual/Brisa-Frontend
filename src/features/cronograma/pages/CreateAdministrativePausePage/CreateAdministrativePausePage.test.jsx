import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { toApiError } from '@/shared/utils/apiError.js';

import { findAll, hookStub, renderDirect } from '../../test-utils/directRender.js';
import { AdministrativePauseForm } from '../../components/AdministrativePauseForm/AdministrativePauseForm.jsx';
import { ASSIGNED_SCHEDULE_STATUS as S } from '../../types/administrativePauseErrors.js';
import { CreateAdministrativePausePage } from './CreateAdministrativePausePage.jsx';
import { useCreateAdministrativePauseForm } from './hooks/useCreateAdministrativePauseForm.js';

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), registrar: vi.fn(), formOptions: null }));

vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/directRender.js')).mockReact(
    await importOriginal(),
  ));

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => mocks.navigate,
}));

vi.mock('../../api/pausasAdministrativas/registerAdministartiveBreak.jsx', () => ({
  registerAdministrativeBreak: (...args) => mocks.registrar(...args),
}));

vi.mock('../../api/pausasAdministrativas/obtenerCronogramaAsignado.js', () => ({
  obtenerCronogramaAsignado: vi.fn(),
}));

vi.mock('./hooks/useCreateAdministrativePauseForm.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useCreateAdministrativePauseForm: (options) => {
      mocks.formOptions = options;
      return actual.useCreateAdministrativePauseForm(options);
    },
  };
});

// Índices de useState en la página: hook de página, formulario y cronograma.
const STATE = Object.freeze({ FORM_ERROR: 0, SUCCESS: 1, FORM: 2, REQUEST_KEY: 5 });

const VALUES = Object.freeze({
  participantId: 'u-qa',
  startDate: '2026-11-10',
  endDate: '2026-11-17',
  reason: 'Motivo QA',
});
const EMPTY = Object.freeze({ participantId: '', startDate: '', endDate: '', reason: '' });

const ACTIVE_SCHEDULE = Object.freeze({
  tieneCronograma: true,
  idCronograma: 'c-1',
  nombre: 'Cohorte 2027-1',
  estado: 'ACTIVO',
  fechaInicio: '2027-02-01T05:00:00.000Z',
  fechaFin: '2027-05-30T05:00:00.000Z',
  puedeRegistrarPausa: true,
  motivoNoDisponible: null,
  mensajeNoDisponible: null,
});
const READY = Object.freeze({ status: S.READY, schedule: ACTIVE_SCHEDULE, error: null });

const backendError = (status, codigo, mensaje) =>
  toApiError({ response: { status, data: { status, codigo, mensaje } } });

function renderForm(props = {}) {
  return renderToStaticMarkup(
    <AdministrativePauseForm form={EMPTY} onChange={() => {}} {...props} />,
  );
}

beforeEach(() => {
  mocks.navigate.mockReset();
  mocks.registrar.mockReset();
});

describe('Registrar pausa administrativa', () => {
  it('CP-12 conserva los campos exactos con etiquetas asociadas', () => {
    const html = renderForm();

    expect(html).toMatch(/<label for="assign-participant"/);
    expect(html).toMatch(/<label[^>]*for="pauseStartDate"/);
    expect(html).toMatch(/<label[^>]*for="pauseEndDate"/);
    expect(html).toMatch(/<label[^>]*for="pauseReason"/);
    expect(html.match(/<input|<textarea/g)).toHaveLength(4);
  });

  it('CP-12 conserva las validaciones y no envía con errores', () => {
    const onValidSubmit = vi.fn();
    const { handleSubmit } = renderDirect(() => useCreateAdministrativePauseForm({ onValidSubmit }));

    handleSubmit({ preventDefault: vi.fn() });
    expect(hookStub.setters[1]).toHaveBeenCalledWith({
      participantId: 'Debes seleccionar un participante.',
      startDate: 'La fecha de inicio es obligatoria.',
      endDate: 'La fecha de fin es obligatoria.',
      reason: 'El motivo de la pausa es obligatorio.',
    });

    const invertidas = renderDirect(
      () => useCreateAdministrativePauseForm({ onValidSubmit }),
      { 0: { ...VALUES, startDate: '2026-11-17', endDate: '2026-11-10' } },
    );
    invertidas.handleSubmit({ preventDefault: vi.fn() });
    expect(hookStub.setters[1]).toHaveBeenCalledWith({
      endDate: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
    });
    expect(onValidSubmit).not.toHaveBeenCalled();
  });

  it('C-ERR-5 la fecha de inicio fuera del rango del cronograma no se envía', () => {
    const onValidSubmit = vi.fn();
    const startDateRange = { min: '2027-02-01', max: '2027-05-30' };
    const { handleSubmit } = renderDirect(
      () => useCreateAdministrativePauseForm({ onValidSubmit }),
      { 0: { ...VALUES, startDate: '2027-06-01', endDate: '2027-06-03' } },
    );

    handleSubmit({ preventDefault: vi.fn() }, { startDateRange });

    expect(hookStub.setters[1]).toHaveBeenCalledWith({
      startDate: 'La fecha de inicio debe estar entre el 01/02/2027 y el 30/05/2027.',
    });
    expect(onValidSubmit).not.toHaveBeenCalled();
  });

  it('CP-12 los errores quedan ligados a su campo', () => {
    const html = renderForm({
      errors: {
        participantId: 'Debes seleccionar un participante.',
        reason: 'El motivo de la pausa es obligatorio.',
      },
    });

    expect(html).toMatch(/aria-describedby="assign-participant-hint assign-participant-error" aria-invalid="true"/);
    expect(html).toMatch(/id="assign-participant-error"[^>]*role="alert">Debes seleccionar un participante\./);
    expect(html).toMatch(/aria-describedby="administrative-pause-reason-error"/);
  });

  it('CA-F1 muestra el cronograma del participante y acota la fecha de inicio', () => {
    const html = renderForm({
      assignedSchedule: READY,
      startDateRange: { min: '2027-02-01', max: '2027-05-30' },
    });

    expect(html).toContain('Cronograma asignado');
    expect(html).toContain('Cohorte 2027-1');
    expect(html).toContain('Activo');
    expect(html).toMatch(/id="pauseStartDate"[^>]*min="2027-02-01"[^>]*max="2027-05-30"|min="2027-02-01"[^>]*max="2027-05-30"[^>]*id="pauseStartDate"/);
    expect(html).toContain('Debe estar entre el 01/02/2027 y el 30/05/2027.');
    expect(html).not.toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  });

  it.each([
    ['sin participante', { status: S.IDLE }],
    ['consultando', { status: S.LOADING }],
    ['con error', { status: S.ERROR, error: toApiError({}) }],
    [
      'sin cronograma',
      {
        status: S.READY,
        schedule: {
          ...ACTIVE_SCHEDULE,
          tieneCronograma: false,
          puedeRegistrarPausa: false,
          motivoNoDisponible: 'SIN_CRONOGRAMA_ASIGNADO',
          mensajeNoDisponible: 'El participante no tiene un cronograma asignado.',
        },
      },
    ],
    [
      'con cronograma inactivo',
      {
        status: S.READY,
        schedule: {
          ...ACTIVE_SCHEDULE,
          estado: 'INACTIVO',
          puedeRegistrarPausa: false,
          motivoNoDisponible: 'CRONOGRAMA_NO_ACTIVO',
          mensajeNoDisponible: 'El cronograma «Cohorte 2027-1» del participante está INACTIVO.',
        },
      },
    ],
  ])('CA-F2 deshabilita «Registrar pausa» %s', (_caso, assignedSchedule) => {
    const html = renderForm({ assignedSchedule });

    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    if (assignedSchedule.schedule) {
      expect(html).toContain(assignedSchedule.schedule.mensajeNoDisponible);
    }
  });

  it('CP-12 conserva endpoint y redirección, y envía la medianoche de Bogotá', async () => {
    vi.useFakeTimers();
    mocks.registrar.mockResolvedValue({});
    renderDirect(CreateAdministrativePausePage);

    await mocks.formOptions.onValidSubmit(VALUES);
    vi.advanceTimersByTime(1500);
    vi.useRealTimers();

    expect(mocks.registrar).toHaveBeenCalledWith('u-qa', {
      fecha_inicio_pausa: '2026-11-10T00:00:00-05:00',
      fecha_fin_pausa: '2026-11-17T00:00:00-05:00',
      motivo_pausa: 'Motivo QA',
    });
    expect(hookStub.setters[STATE.SUCCESS]).toHaveBeenCalledWith('¡Pausa administrativa registrada correctamente!');
    expect(mocks.navigate).toHaveBeenCalledWith('/app/administrativo/cronograma/pausas');
  });

  it('CA-F3 el rechazo del backend se muestra tal cual, con role="alert", sin redirigir', async () => {
    const solapada = backendError(
      409,
      'PAUSA_SOLAPADA',
      'La pausa se solapa con la pausa registrada del 11/09/2026 al 15/09/2026.',
    );
    mocks.registrar.mockRejectedValue(solapada);
    renderDirect(CreateAdministrativePausePage);

    await mocks.formOptions.onValidSubmit(VALUES);

    expect(hookStub.setters[STATE.FORM_ERROR]).toHaveBeenLastCalledWith(solapada);
    expect(mocks.navigate).not.toHaveBeenCalled();

    const html = renderForm({ formError: solapada });
    expect(html).toMatch(/role="alert"[\s\S]*La pausa se solapa con la pausa registrada del 11\/09\/2026 al 15\/09\/2026\./);
  });

  it('un rechazo por el estado del cronograma vuelve a consultarlo', async () => {
    mocks.registrar.mockRejectedValue(
      backendError(422, 'CRONOGRAMA_NO_ACTIVO', 'El cronograma «X» del participante está INACTIVO.'),
    );
    renderDirect(CreateAdministrativePausePage, { [STATE.FORM]: VALUES });

    await mocks.formOptions.onValidSubmit(VALUES);

    expect(hookStub.setters[STATE.REQUEST_KEY]).toHaveBeenCalled();
  });

  it('tras registrar, el envío queda bloqueado mientras redirige', () => {
    const tree = renderDirect(CreateAdministrativePausePage, { [STATE.SUCCESS]: 'Registrada.' });
    const [form] = findAll(tree, (el) => el.type === AdministrativePauseForm);

    expect(form.props.submitDisabled).toBe(true);
    expect(renderToStaticMarkup(tree)).toMatch(/role="status"[\s\S]*Registrada\./);
  });

  it('C-ERR-2 ya no se lee data.message a mano', () => {
    const source = readFileSync(
      new URL('./hooks/useCreateAdministrativePausePage.js', import.meta.url),
      'utf8',
    );

    expect(source).not.toMatch(/data\??\.message/);
  });

  it('privacidad: ningún console.log expone participante o motivo', () => {
    const files = [
      './CreateAdministrativePausePage.jsx',
      './hooks/useCreateAdministrativePausePage.js',
      './hooks/useParticipantAssignedSchedule.js',
      '../../components/AdministrativePauseForm/AdministrativePauseForm.jsx',
      '../../components/AssignedScheduleCard/AssignedScheduleCard.jsx',
      '../AdministrativePauseHistoryPage/AdministrativePauseHistoryPage.jsx',
    ].map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'));

    for (const source of files) {
      expect(source).not.toMatch(/console\.log/);
      // Los console.error existentes solo registran el estado HTTP.
      expect(source).not.toMatch(/console\.error\([^)]*(motivo|reason|idUsuario|payload)/);
    }
  });

  it('CP-18 un solo h1 y sin <main>', () => {
    const html = renderToStaticMarkup(renderDirect(CreateAdministrativePausePage));

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain('<main');
  });
});
