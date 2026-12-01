import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { ASSIGNED_SCHEDULE_STATUS as S } from '../../../types/administrativePauseErrors.js';
import { useParticipantAssignedSchedule } from './useParticipantAssignedSchedule.js';

/*
 * React mínimo para entorno node que conserva el estado entre renders:
 * cada useState es una celda por orden de llamada; los efectos se guardan
 * para ejecutarlos a mano.
 */
const react = vi.hoisted(() => ({ cells: [], effects: [], index: 0 }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = initial;
    return [
      react.cells[i],
      (update) => {
        react.cells[i] =
          typeof update === 'function' ? update(react.cells[i]) : update;
      },
    ];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
}));

vi.mock('../../../api/pausasAdministrativas/obtenerCronogramaAsignado.js', () => ({
  obtenerCronogramaAsignado: vi.fn(),
}));

const RESPONSE = (nombre) => ({
  tiene_cronograma: true,
  id_cronograma: 'c-1',
  nombre_cronograma: nombre,
  estado_cronograma: 'ACTIVO',
  fecha_inicio_usuario: '2027-02-01T05:00:00.000Z',
  fecha_fin_usuario: '2027-05-30T05:00:00.000Z',
  puede_registrar_pausa: true,
  motivo_no_disponible: null,
  mensaje_no_disponible: null,
});

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

// El hook llega como argumento, como en las demás pruebas de hooks.
function render(participantId, source, hook = useParticipantAssignedSchedule) {
  react.index = 0;
  react.effects = [];
  return hook(participantId, source);
}

beforeEach(() => {
  react.cells = [];
});

describe('useParticipantAssignedSchedule (RF-22B)', () => {
  it('sin participante no consulta', () => {
    const fetchAssignedSchedule = vi.fn();

    expect(render('', { fetchAssignedSchedule }).status).toBe(S.IDLE);
    react.effects[0]();
    expect(fetchAssignedSchedule).not.toHaveBeenCalled();
  });

  it('consulta al elegir un participante y pasa de cargando a listo', async () => {
    const fetchAssignedSchedule = vi.fn().mockResolvedValue(RESPONSE('Cohorte A'));
    const source = { fetchAssignedSchedule };

    expect(render('u-a', source).status).toBe(S.LOADING);
    react.effects[0]();
    await vi.waitFor(() => expect(react.cells[0]).not.toBeNull());

    const result = render('u-a', source);
    expect(result.status).toBe(S.READY);
    expect(result.schedule.nombre).toBe('Cohorte A');
    expect(fetchAssignedSchedule).toHaveBeenCalledWith('u-a', {
      signal: expect.any(AbortSignal),
    });
  });

  it('CA-I2 ignora la respuesta tardía del participante anterior', async () => {
    const lentaA = deferred();
    const fetchAssignedSchedule = vi
      .fn()
      .mockReturnValueOnce(lentaA.promise)
      .mockResolvedValueOnce(RESPONSE('Cohorte B'));
    const source = { fetchAssignedSchedule };

    render('u-a', source);
    const cleanupA = react.effects[0]();

    // Cambio rápido de participante: React limpia el efecto anterior.
    cleanupA();
    render('u-b', source);
    react.effects[0]();
    await vi.waitFor(() => expect(react.cells[0]?.participantId).toBe('u-b'));

    lentaA.resolve(RESPONSE('Cohorte A'));
    await Promise.resolve();
    await Promise.resolve();

    const result = render('u-b', source);
    expect(result.status).toBe(S.READY);
    expect(result.schedule.nombre).toBe('Cohorte B');
  });

  it('expone el error normalizado del backend', async () => {
    const error = toApiError({
      response: { status: 404, data: { codigo: 'PARTICIPANTE_NO_ENCONTRADO', mensaje: 'No existe.' } },
    });
    const source = { fetchAssignedSchedule: vi.fn().mockRejectedValue(error) };

    render('u-a', source);
    react.effects[0]();
    await vi.waitFor(() => expect(react.cells[0]).not.toBeNull());

    expect(render('u-a', source)).toMatchObject({ status: S.ERROR, error });
  });

  it('una respuesta con forma inválida se presenta como error genérico', async () => {
    const source = { fetchAssignedSchedule: vi.fn().mockResolvedValue({}) };

    render('u-a', source);
    react.effects[0]();
    await vi.waitFor(() => expect(react.cells[0]).not.toBeNull());

    expect(render('u-a', source).error).toMatchObject({
      codigo: 'DESCONOCIDO',
      mensaje: '',
    });
  });

  it('reload vuelve a consultar', () => {
    const result = render('u-a', { fetchAssignedSchedule: vi.fn() });

    result.reload();

    expect(react.cells[1]).toBe(1);
    expect(render('u-a', { fetchAssignedSchedule: vi.fn() }).status).toBe(S.LOADING);
  });
});
