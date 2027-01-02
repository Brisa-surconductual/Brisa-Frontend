import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { hookStub, renderDirect } from '../test-utils/directRender.js';
import { useScheduleList } from '../pages/ScheduleManagementPage/hooks/useScheduleList.js';
import { useAssignedSchedule } from './useAssignedSchedule.js';
import { useCurrentContents } from './useCurrentContents.js';
import { useScheduleActivation } from './useScheduleActivation.js';

const mocks = vi.hoisted(() => ({
  cronograma: vi.fn(),
  contenidos: vi.fn(),
  activar: vi.fn(),
  listar: vi.fn(),
}));

vi.mock('react', async (importOriginal) =>
  (await import('../test-utils/directRender.js')).mockReact(
    await importOriginal(),
  ));
vi.mock('../api/cronograma/obtenerMiCronograma.js', () => ({
  obtenerMiCronograma: mocks.cronograma,
}));
vi.mock('../api/contenidoVigente/obtenerMiContenidoVigente.jsx', () => ({
  obtenerMiContenidoVigente: mocks.contenidos,
}));
vi.mock('../api/cronograma/activarCronograma.js', () => ({
  activarCronograma: mocks.activar,
}));
vi.mock('../api/cronograma/listSchedule', () => ({
  listSchedule: mocks.listar,
}));

const SIN_CONEXION = toApiError(new Error('Network Error'));
const rechazo = (status, message) =>
  toApiError({ response: { status, data: { statusCode: status, message } } });

// useState 0: datos; 1: carga; 2: error (igual en los tres hooks de consulta).
async function cargar(useHook, consulta, error) {
  consulta.mockRejectedValue(error);
  renderDirect(useHook);
  hookStub.effects[0]();
  await vi.waitFor(() =>
    expect(hookStub.setters[1]).toHaveBeenLastCalledWith(false),
  );
  return hookStub.setters[2].mock.calls.at(-1)[0];
}

beforeEach(() => vi.resetAllMocks());

describe('Hooks de cronograma con el error normalizado', () => {
  it('useAssignedSchedule: solo el 404 es «sin cronograma»', async () => {
    const texto = 'No pudimos consultar tu cronograma. Intenta nuevamente.';
    const cargarCon = (error) =>
      cargar(useAssignedSchedule, mocks.cronograma, error);

    expect(await cargarCon(rechazo(404, 'No asignado.'))).toBe('');
    expect(await cargarCon(rechazo(500, 'Internal server error'))).toBe(texto);
    expect(await cargarCon(SIN_CONEXION)).toBe(texto);
  });

  it('useCurrentContents: distingue 404, planificación, sesión y fallo', async () => {
    const cargarCon = (error) =>
      cargar(useCurrentContents, mocks.contenidos, error);
    const generico =
      'No pudimos consultar tu contenido vigente. Intenta nuevamente.';

    expect(await cargarCon(rechazo(404, 'No asignado.'))).toBe('');
    expect(
      await cargarCon(
        rechazo(422, 'El cronograma no tiene unidades temporales definidas.'),
      ),
    ).toContain('su planificación aún no está completa');
    expect(await cargarCon(rechazo(401, 'Sesión inválida.'))).toContain(
      'Tu sesión terminó',
    );
    expect(await cargarCon(rechazo(500, 'Internal server error'))).toBe(generico);
    expect(await cargarCon(SIN_CONEXION)).toBe(generico);
  });

  it('useScheduleList: distingue la sesión terminada de un fallo', async () => {
    const cargarCon = (error) => cargar(useScheduleList, mocks.listar, error);

    expect(await cargarCon(rechazo(401, 'Sesión inválida.'))).toBe(
      'Tu sesión terminó. Inicia sesión nuevamente.',
    );
    expect(await cargarCon(SIN_CONEXION)).toBe(
      'No pudimos cargar los cronogramas. Intenta nuevamente.',
    );
  });

  it.each([
    ['mensaje del backend', rechazo(422, 'Faltan unidades.'), 'Faltan unidades.'],
    ['mensajes en arreglo', rechazo(400, ['Uno.', 'Dos.']), 'Uno. Dos.'],
    ['sin conexión', SIN_CONEXION, 'No pudimos activar el cronograma. Intenta nuevamente.'],
    ['fallo interno', new TypeError('x is undefined'), 'No pudimos activar el cronograma. Intenta nuevamente.'],
  ])('useScheduleActivation: %s', async (_caso, error, esperado) => {
    mocks.activar.mockRejectedValue(error);
    const onActivated = vi.fn();
    const { confirmActivation } = renderDirect(useScheduleActivation, {}, {
      schedule: { idCronograma: 's-1' },
      onActivated,
    });

    await confirmActivation();

    expect(hookStub.setters[2]).toHaveBeenLastCalledWith(esperado);
    expect(hookStub.setters[1]).toHaveBeenLastCalledWith(false);
    expect(hookStub.setters[0]).not.toHaveBeenCalled();
    expect(onActivated).not.toHaveBeenCalled();
  });
});
