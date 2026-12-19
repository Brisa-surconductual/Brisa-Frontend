import { describe, expect, it } from 'vitest';

import { API_ERROR_CLIENTE, toApiError } from '@/shared/utils/apiError.js';

import {
  achievedItem,
  achievementsResponse,
  CONDITION_MARK,
  emptyCatalog,
  mixedAchievements,
  noneAchieved,
  pendingItem,
} from '../test-utils/achievementsFixtures.js';
import { ACHIEVEMENTS_LOAD_STATUS as L } from '../types/achievements.js';

import {
  classifyAchievementsError,
  interpretAchievements,
  invalidAchievementsResponse,
  isValidAchievementsResponse,
  toAchievementsErrorDisplay,
} from './achievements.js';

const view = (data) => interpretAchievements(data).view;

describe('interpretAchievements (RF-72)', () => {
  it('catálogo vacío: es válido y se distingue de cero logros alcanzados', () => {
    const empty = view(emptyCatalog());

    expect(empty.isEmpty).toBe(true);
    expect(empty.achieved).toEqual([]);
    expect(empty.pending).toEqual([]);
  });

  it('ningún logro alcanzado: catálogo completo como pendiente, no vacío', () => {
    const none = view(noneAchieved());

    expect(none.isEmpty).toBe(false);
    expect(none.achievedCount).toBe(0);
    expect(none.summaryText).toBe('0 de 6 logros alcanzados');
    expect(none.pending).toHaveLength(6);
    expect(none.pending.every((item) => item.statusText === 'Por alcanzar')).toBe(true);
  });

  it('algunos alcanzados: separa los grupos y conserva el orden del backend', () => {
    const mixed = view(mixedAchievements());

    expect(mixed.summaryText).toBe('3 de 6 logros alcanzados');
    expect(mixed.achieved.map((item) => item.code)).toEqual(['LOG-01', 'LOG-02', 'LOG-04']);
    expect(mixed.pending.map((item) => item.code)).toEqual(['LOG-03', 'LOG-05', 'LOG-06']);
    expect(mixed.achieved[0]).toMatchObject({
      name: 'Logro LOG-01',
      description: 'Descripción sintética de LOG-01.',
      statusText: 'Alcanzado el 22 de noviembre de 2026',
    });
  });

  it('todos alcanzados', () => {
    const all = view(achievementsResponse([achievedItem('LOG-01'), achievedItem('LOG-02')]));

    expect(all.summaryText).toBe('2 de 2 logros alcanzados');
    expect(all.pending).toEqual([]);
  });

  it('el total visible sale de la respuesta, no de un catálogo fijo de seis', () => {
    expect(view(achievementsResponse([pendingItem('LOG-01')])).summaryText).toBe(
      '0 de 1 logro alcanzado',
    );
  });

  it('la fecha civil no se desplaza de día por la zona horaria', () => {
    const first = view(achievementsResponse([achievedItem('LOG-01', '2026-01-01')]));
    expect(first.achieved[0].statusText).toBe('Alcanzado el 1 de enero de 2026');
  });

  it('la condición técnica nunca llega a la vista', () => {
    const serialized = JSON.stringify(view(mixedAchievements()));

    expect(serialized).not.toContain(CONDITION_MARK);
    expect(serialized).not.toContain('condicion');
    expect(serialized).not.toContain('>=');
  });
});

describe('isValidAchievementsResponse (RF-72)', () => {
  const valid = mixedAchievements();
  const withItem = (index, overrides) =>
    achievementsResponse(
      valid.logros.map((item, i) => (i === index ? { ...item, ...overrides } : item)),
    );

  it('acepta las respuestas del contrato', () => {
    expect(isValidAchievementsResponse(valid)).toBe(true);
    expect(isValidAchievementsResponse(noneAchieved())).toBe(true);
    expect(isValidAchievementsResponse(emptyCatalog())).toBe(true);
  });

  it.each([
    ['null', null],
    ['un arreglo', []],
    ['sin logros', { total_catalogo: 0, total_alcanzados: 0 }],
    ['logros no arreglo', { total_catalogo: 0, total_alcanzados: 0, logros: {} }],
    ['sin totales', { logros: [] }],
    ['total no entero', { ...valid, total_catalogo: 6.5 }],
    ['total negativo', { ...emptyCatalog(), total_catalogo: -1 }],
    ['total en texto', { ...valid, total_catalogo: '6' }],
    ['total distinto de la lista', { ...valid, total_catalogo: 7 }],
    ['alcanzados distinto de la lista', { ...valid, total_alcanzados: 4 }],
  ])('rechaza %s', (_case, data) => {
    expect(isValidAchievementsResponse(data)).toBe(false);
    expect(interpretAchievements(data)).toEqual({ ok: false });
  });

  it('rechaza códigos repetidos', () => {
    const repeated = achievementsResponse([pendingItem('LOG-01'), pendingItem('LOG-01')]);
    expect(isValidAchievementsResponse(repeated)).toBe(false);
  });

  it.each([
    ['código vacío', 2, { codigo: '' }],
    ['sin nombre', 2, { nombre: undefined }],
    ['nombre en blanco', 2, { nombre: '  ' }],
    ['descripción no texto', 2, { descripcion: 5 }],
    ['alcanzado no booleano', 2, { alcanzado: 'false' }],
    ['logro null', 2, null],
  ])('rechaza un logro con %s', (_case, index, overrides) => {
    const data =
      overrides === null
        ? { ...valid, logros: valid.logros.map((item, i) => (i === index ? null : item)) }
        : withItem(index, overrides);
    expect(isValidAchievementsResponse(data)).toBe(false);
  });

  it.each([
    ['alcanzado sin fecha', 0, { fecha_cumplimiento: null }],
    ['alcanzado sin condición', 0, { condicion: null }],
    ['fecha con hora', 0, { fecha_cumplimiento: '2026-11-22T05:00:00Z' }],
    ['fecha inexistente', 0, { fecha_cumplimiento: '2026-02-30' }],
    ['fecha con otro formato', 0, { fecha_cumplimiento: '22/11/2026' }],
    ['pendiente con fecha', 2, { fecha_cumplimiento: '2026-11-22' }],
    ['pendiente con condición', 2, { condicion: 'racha_activa >= 7' }],
  ])('rechaza la incoherencia: %s', (_case, index, overrides) => {
    expect(isValidAchievementsResponse(withItem(index, overrides))).toBe(false);
  });
});

describe('classifyAchievementsError (RF-72)', () => {
  const http = (status, codigo, mensaje = 'Del backend.') =>
    toApiError({ response: { status, data: { status, codigo, mensaje } } });

  it('red: conexión con reintento', () => {
    const failure = classifyAchievementsError(toApiError(new Error('Network Error')));

    expect(failure).toEqual({ status: L.CONNECTION_ERROR, message: '', canRetry: true });
    expect(toAchievementsErrorDisplay(failure).codigo).toBe(API_ERROR_CLIENTE.SIN_CONEXION);
  });

  it('401: sesión, sin mensaje ni reintento', () => {
    expect(classifyAchievementsError(http(401, 'NO_AUTENTICADO')).status).toBe(L.UNAUTHENTICATED);
  });

  it('403: texto propio, sin el mensaje del backend y sin reintento', () => {
    const failure = classifyAchievementsError(http(403, 'ROL_NO_PERMITIDO'));

    expect(failure.status).toBe(L.DENIED);
    expect(failure.message).not.toContain('Del backend');
    expect(failure.canRetry).toBe(false);
  });

  it('5xx: mensaje del backend y reintento si es reintentable', () => {
    const failure = classifyAchievementsError(http(500, 'ERROR_INTERNO'));

    expect(failure.status).toBe(L.SERVER_ERROR);
    expect(failure.message).toBe('Del backend.');
    expect(failure.canRetry).toBe(true);
  });

  it('respuesta inválida: texto propio con reintento', () => {
    expect(invalidAchievementsResponse()).toMatchObject({
      status: L.INVALID_RESPONSE,
      canRetry: true,
    });
  });
});
