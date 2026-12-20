import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TRACKING_CLIENT_ERROR } from '../services/trackingErrors.js';
import { INITIAL_TRACKING_QUERY, valueToSort, withFilter, withSort } from '../services/trackingQuery.js';
import { TRACKING_SOURCE_MODE } from '../types/participantTracking.js';
import { resetDemoScenarios } from './demoScenarioTestEnv.js';
import {
  getParticipantAlertHistory,
  getParticipantTrackingProfile,
  getTrackingSourceMode,
  listCohortTracking,
} from './trackingSource.js';

const http = vi.hoisted(() => ({
  fetchCohortParticipantIndicators: vi.fn(),
  fetchParticipantTrackingProfile: vi.fn(),
  fetchParticipantAlertHistory: vi.fn(),
  listCohortParticipants: vi.fn(),
}));

vi.mock('../api/seguimientoParticipantesApi.js', () => ({
  fetchCohortParticipantIndicators: http.fetchCohortParticipantIndicators,
  fetchParticipantTrackingProfile: http.fetchParticipantTrackingProfile,
  fetchParticipantAlertHistory: http.fetchParticipantAlertHistory,
}));

vi.mock('../api/participantesCohorteApi.js', async (importOriginal) => ({
  ...(await importOriginal()),
  listCohortParticipants: http.listCohortParticipants,
}));

const COHORT = 'c0000000-0000-4000-8000-000000000001';
const CODE = 'P-7F3A91C2';

const member = (code, participationStatus = 'ACTIVO') => ({ code, participationStatus });

function enableDemo() {
  vi.stubEnv('DEV', true);
  vi.stubEnv('VITE_M08_DEMO', 'true');
}

function useApi() {
  vi.stubEnv('VITE_M08_DEMO', '');
}


beforeEach(() => {
  resetDemoScenarios(vi);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Modo de la fuente', () => {
  it.each([
    ['sin la variable', true, ''],
    ['en producción, aunque exista la variable', false, 'true'],
  ])('%s: API real', (_, dev, flag) => {
    vi.stubEnv('DEV', dev);
    vi.stubEnv('VITE_M08_DEMO', flag);

    expect(getTrackingSourceMode()).toBe(TRACKING_SOURCE_MODE.API);
  });

  it('con VITE_M08_DEMO=true en desarrollo: no disponible, sin fuente ficticia', () => {
    enableDemo();

    expect(getTrackingSourceMode()).toBe(TRACKING_SOURCE_MODE.DEMO_UNAVAILABLE);
  });
});

describe('Modo de demostración: el seguimiento real no se combina con cohortes ficticias', () => {
  it.each([
    ['listado (RF-142)', () => listCohortTracking('demo-cohorte-b', INITIAL_TRACKING_QUERY)],
    ['ficha (RF-128)', () => getParticipantTrackingProfile('demo-cohorte-b', 'PART-0004')],
    ['ficha con un seudónimo válido (RF-128)', () => getParticipantTrackingProfile(COHORT, CODE)],
    ['historial (RF-129)', () => getParticipantAlertHistory('demo-cohorte-b', CODE, { offset: 0, limit: 20 })],
  ])('%s: rechaza sin consultar el servidor ni responder datos ficticios', async (_, query) => {
    enableDemo();

    await expect(query()).rejects.toThrow('no está disponible en la demostración');
    expect(http.fetchCohortParticipantIndicators).not.toHaveBeenCalled();
    expect(http.fetchParticipantTrackingProfile).not.toHaveBeenCalled();
    expect(http.fetchParticipantAlertHistory).not.toHaveBeenCalled();
    expect(http.listCohortParticipants).not.toHaveBeenCalled();
  });
});

describe('Listado en la API (RF-142)', () => {
  it('pide al backend los filtros, el orden y la página con sus nombres reales', async () => {
    useApi();
    const body = { items: [], total: 0, offset: 0, limit: 20 };
    const signal = new AbortController().signal;
    http.fetchCohortParticipantIndicators.mockResolvedValue(body);
    const query = withSort(withFilter(withFilter(INITIAL_TRACKING_QUERY, 'level', 'AVANZADO'), 'alerts', 'false'), valueToSort('alertas_atendidas:DESC'));

    await expect(listCohortTracking(COHORT, query, { signal })).resolves.toBe(body);
    expect(http.fetchCohortParticipantIndicators).toHaveBeenCalledWith(
      COHORT,
      { nivel_progreso: 'AVANZADO', con_alertas: 'false', orden_campo: 'alertas_atendidas', orden_direccion: 'DESC', offset: 0, limit: 20 },
      { signal },
    );
  });

  it('nunca carga la demostración ni datos ficticios', async () => {
    useApi();
    http.fetchCohortParticipantIndicators.mockRejectedValue({ status: 503, codigo: 'M05_NO_DISPONIBLE' });

    await expect(listCohortTracking('demo-cohorte-b', INITIAL_TRACKING_QUERY)).rejects.toMatchObject({ status: 503 });
  });
});

describe('Ficha en la API (RF-128): identidad y pertenencia', () => {
  it('comprueba la pertenencia activa a la cohorte y luego pide el perfil por el seudónimo', async () => {
    useApi();
    const body = { codigo_participante: CODE };
    http.listCohortParticipants.mockResolvedValue([member('P-00000001'), member(CODE)]);
    http.fetchParticipantTrackingProfile.mockResolvedValue(body);

    await expect(getParticipantTrackingProfile(COHORT, 'p-7f3a91c2')).resolves.toBe(body);
    expect(http.listCohortParticipants).toHaveBeenCalledWith(COHORT);
    expect(http.fetchParticipantTrackingProfile).toHaveBeenCalledWith(CODE, undefined);
    expect(http.listCohortParticipants.mock.invocationCallOrder[0]).toBeLessThan(
      http.fetchParticipantTrackingProfile.mock.invocationCallOrder[0],
    );
  });

  it('204: sin perfil', async () => {
    useApi();
    http.listCohortParticipants.mockResolvedValue([member(CODE)]);
    http.fetchParticipantTrackingProfile.mockResolvedValue(null);

    await expect(getParticipantTrackingProfile(COHORT, CODE)).resolves.toBeNull();
  });

  it.each([
    ['referencia ficticia', 'seg-k7m2q9'],
    ['código de la demostración', 'PART-0004'],
    ['UUID', 'c0000000-0000-4000-8000-000000000001'],
    ['correo', 'persona@correo.com'],
    ['vacío', ''],
    ['nulo', null],
  ])('identificador falso (%s): ninguna petición', async (_, code) => {
    useApi();

    await expect(getParticipantTrackingProfile(COHORT, code)).rejects.toMatchObject({ codigo: TRACKING_CLIENT_ERROR.INVALID_CODE });
    expect(http.listCohortParticipants).not.toHaveBeenCalled();
    expect(http.fetchParticipantTrackingProfile).not.toHaveBeenCalled();
  });

  it.each([
    ['no es miembro de la cohorte', [member('P-00000001')]],
    ['fue retirado de la cohorte', [member(CODE, 'INACTIVO')]],
    ['está pendiente de validación', [member(CODE, 'PENDIENTE_VALIDACION')]],
    ['la cohorte no tiene participantes', []],
  ])('acceso directo por URL a un participante que %s: no se pide el perfil', async (_, members) => {
    useApi();
    http.listCohortParticipants.mockResolvedValue(members);

    await expect(getParticipantTrackingProfile(COHORT, CODE)).rejects.toMatchObject({ codigo: TRACKING_CLIENT_ERROR.OUTSIDE_COHORT });
    expect(http.fetchParticipantTrackingProfile).not.toHaveBeenCalled();
  });

  it('cohorte inexistente: 404 COHORTE_NO_ENCONTRADA sin pedir el perfil', async () => {
    useApi();
    http.listCohortParticipants.mockResolvedValue(null);

    await expect(getParticipantTrackingProfile(COHORT, CODE)).rejects.toMatchObject({ status: 404, codigo: 'COHORTE_NO_ENCONTRADA' });
    expect(http.fetchParticipantTrackingProfile).not.toHaveBeenCalled();
  });

  it('la comprobación de pertenencia falla (403, red o respuesta inválida): no se pide el perfil', async () => {
    useApi();
    http.listCohortParticipants.mockRejectedValue({ status: 403, codigo: 'ACCESO_DENEGADO' });

    await expect(getParticipantTrackingProfile(COHORT, CODE)).rejects.toMatchObject({ status: 403 });
    expect(http.fetchParticipantTrackingProfile).not.toHaveBeenCalled();
  });

  it.each([
    [403, 'SIN_PERMISO_INDIVIDUAL'],
    [404, 'PARTICIPANTE_NO_ENCONTRADO'],
    [409, 'INCONSISTENCIA_PARTICIPANTE'],
    [503, 'M05_NO_DISPONIBLE'],
  ])('el error %i %s del perfil llega sin alterarse', async (status, codigo) => {
    useApi();
    http.listCohortParticipants.mockResolvedValue([member(CODE)]);
    http.fetchParticipantTrackingProfile.mockRejectedValue({ status, codigo });

    await expect(getParticipantTrackingProfile(COHORT, CODE)).rejects.toEqual({ status, codigo });
  });
});

describe('Historial en la API (RF-129)', () => {
  const PAGE = { offset: 20, limit: 20 };

  it('pide el historial por el seudónimo normalizado, con la página y sin comprobar la pertenencia', async () => {
    useApi();
    const body = { modo_consulta: 'SOLO_LECTURA' };
    const options = { signal: new AbortController().signal };
    http.fetchParticipantAlertHistory.mockResolvedValue(body);

    await expect(getParticipantAlertHistory(COHORT, 'p-7f3a91c2', PAGE, options)).resolves.toBe(body);
    expect(http.fetchParticipantAlertHistory).toHaveBeenCalledWith(CODE, PAGE, options);
    expect(http.listCohortParticipants).not.toHaveBeenCalled();
  });

  it('204: sin alertas', async () => {
    useApi();
    http.fetchParticipantAlertHistory.mockResolvedValue(null);

    await expect(getParticipantAlertHistory(COHORT, CODE, PAGE)).resolves.toBeNull();
  });

  it.each([
    ['referencia ficticia', 'seg-k7m2q9'],
    ['código de la demostración', 'PART-0004'],
    ['UUID', 'c0000000-0000-4000-8000-000000000001'],
    ['correo', 'persona@correo.com'],
    ['vacío', ''],
    ['nulo', null],
  ])('identificador falso (%s): INVALID_CODE y ninguna petición', async (_, code) => {
    useApi();

    await expect(getParticipantAlertHistory(COHORT, code, PAGE)).rejects.toMatchObject({
      codigo: TRACKING_CLIENT_ERROR.INVALID_CODE,
    });
    expect(http.fetchParticipantAlertHistory).not.toHaveBeenCalled();
  });

  it('propaga el error normalizado del API', async () => {
    useApi();
    const error = Object.assign(new Error('x'), { status: 409, codigo: 'INCONSISTENCIA_PARTICIPANTE', mensaje: 'Texto' });
    http.fetchParticipantAlertHistory.mockRejectedValue(error);

    await expect(getParticipantAlertHistory(COHORT, CODE, PAGE)).rejects.toBe(error);
  });
});
