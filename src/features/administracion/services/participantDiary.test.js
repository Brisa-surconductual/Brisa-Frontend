import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { DIARY_FILTER_ERROR, DIARY_QUERY_STATUS as S } from '../types/participantDiary.js';

import {
  buildDiaryParams,
  classifyDiaryError,
  diaryPagination,
  hasActiveFilters,
  interpretParticipantDiary,
  isValidDiaryDate,
  offsetForPage,
  validateDiaryFilters,
} from './participantDiary.js';

/*
 * Datos sintéticos: ningún texto proviene de un diario real.
 */
const CODE = 'P-1A2B3C4D';
const id = (n) => `5b0e8c1a-7d2f-4e63-9a1b-00000000000${n}`;

const item = (n, changes = {}) => ({
  id_entrada: id(n),
  estado_emocional: 'Ansioso',
  codigo_estado: 'ANSIOSO',
  nivel_deseo_consumo: 3,
  deseo_no_seguro: false,
  fecha_hora_registro: `2026-12-0${8 - n}T15:00:00.000Z`,
  contenido_texto: `Texto sintético ${n}.`,
  conteo_palabras: 3,
  ...changes,
});

const body = (items, changes = {}) => ({
  codigo_participante: CODE,
  items,
  total: items.length,
  offset: 0,
  limit: 20,
  ...changes,
});

const REQUEST = Object.freeze({ code: CODE, offset: 0, limit: 20 });
const httpError = (status, data = {}) => toApiError({ response: { status, data } });

describe('validateDiaryFilters', () => {
  it('sin filtros es válido y vacío', () => {
    expect(validateDiaryFilters({ startDate: '', endDate: '', emotionCode: '' })).toEqual({
      ok: true,
      filters: { startDate: '', endDate: '', emotionCode: '' },
    });
  });

  it.each([
    ['solo fecha inicial', { startDate: '2026-12-01' }],
    ['solo fecha final', { endDate: '2026-12-07' }],
    ['rango completo', { startDate: '2026-12-01', endDate: '2026-12-07' }],
    ['un solo día', { startDate: '2026-12-07', endDate: '2026-12-07' }],
    ['solo estado', { emotionCode: 'ANSIOSO' }],
    ['rango y estado', { startDate: '2026-12-01', endDate: '2026-12-07', emotionCode: 'NO_SEGURO' }],
  ])('%s es válido', (_, draft) => {
    expect(validateDiaryFilters({ startDate: '', endDate: '', emotionCode: '', ...draft }).ok).toBe(true);
  });

  it('normaliza el código a mayúsculas sin espacios al borde', () => {
    expect(validateDiaryFilters({ emotionCode: '  ansioso ' }).filters.emotionCode).toBe('ANSIOSO');
  });

  it.each(['2026-02-30', '2026-13-01', '0000-01-01', '2026-12-1', '2026/12/01', '2026-12-01T00:00:00Z', 'ayer'])(
    'rechaza la fecha %s sin consultar',
    (value) => {
      expect(isValidDiaryDate(value)).toBe(false);
      expect(validateDiaryFilters({ startDate: value })).toEqual({
        ok: false,
        errors: { startDate: DIARY_FILTER_ERROR.INVALID_DATE },
      });
    },
  );

  it('acepta el 29 de febrero solo en año bisiesto', () => {
    expect(isValidDiaryDate('2028-02-29')).toBe(true);
    expect(isValidDiaryDate('2026-02-29')).toBe(false);
  });

  it('rechaza un inicio posterior al fin', () => {
    expect(validateDiaryFilters({ startDate: '2026-12-08', endDate: '2026-12-07' })).toEqual({
      ok: false,
      errors: { endDate: DIARY_FILTER_ERROR.INVALID_RANGE },
    });
  });

  it.each(['A', 'ANSIOSO OR 1=1', 'ÁNIMO', '1ESTADO', 'ANSIOSO-', 'X'.repeat(41)])(
    'rechaza el código %s',
    (value) => {
      expect(validateDiaryFilters({ emotionCode: value }).errors).toEqual({
        emotionCode: DIARY_FILTER_ERROR.INVALID_EMOTION_CODE,
      });
    },
  );

  it('reconoce filtros activos', () => {
    expect(hasActiveFilters({ startDate: '', endDate: '', emotionCode: '' })).toBe(false);
    expect(hasActiveFilters({ startDate: '', endDate: '', emotionCode: 'TRISTE' })).toBe(true);
  });
});

describe('buildDiaryParams', () => {
  it('offset = (página - 1) × 20 y solo los filtros aplicados', () => {
    expect(offsetForPage(1)).toBe(0);
    expect(offsetForPage(3)).toBe(40);
    expect(buildDiaryParams({ startDate: '', endDate: '', emotionCode: '' }, 1)).toEqual({ offset: 0, limit: 20 });
    expect(
      buildDiaryParams({ startDate: '2026-12-01', endDate: '2026-12-07', emotionCode: 'ANSIOSO' }, 2),
    ).toEqual({
      offset: 20,
      limit: 20,
      fecha_inicio: '2026-12-01',
      fecha_fin: '2026-12-07',
      codigo_estado: 'ANSIOSO',
    });
  });
});

describe('interpretParticipantDiary', () => {
  it('proyecta solo los campos del contrato, sin modificar el texto', () => {
    const text = '  Línea uno\n<b>no es HTML</b> & "comillas"  ';
    const result = interpretParticipantDiary(
      body([item(1, { contenido_texto: text, id_usuario: 'privado', correo: 'x@example.invalid' })]),
      REQUEST,
    );

    expect(result.ok).toBe(true);
    expect(result.page.entries).toEqual([
      {
        id: id(1),
        emotionLabel: 'Ansioso',
        emotionCode: 'ANSIOSO',
        cravingLevel: 3,
        cravingUnsure: false,
        recordedAt: '2026-12-07T15:00:00.000Z',
        text,
        wordCount: 3,
      },
    ]);
    expect(JSON.stringify(result)).not.toMatch(/privado|example\.invalid|id_usuario|correo/);
  });

  it('acepta «No estoy seguro» con nivel nulo', () => {
    const result = interpretParticipantDiary(
      body([item(1, { nivel_deseo_consumo: null, deseo_no_seguro: true })]),
      REQUEST,
    );

    expect(result.page.entries[0]).toMatchObject({ cravingLevel: null, cravingUnsure: true });
  });

  it('acepta un diario vacío y una página posterior vacía cuando el offset supera el total', () => {
    expect(interpretParticipantDiary(body([]), REQUEST).ok).toBe(true);
    expect(interpretParticipantDiary(body([], { total: 3, offset: 20 }), { ...REQUEST, offset: 20 }).ok).toBe(true);
  });

  it('acepta empates de fecha en orden descendente', () => {
    const same = '2026-12-07T15:00:00.000Z';
    expect(
      interpretParticipantDiary(body([item(2, { fecha_hora_registro: same }), item(1, { fecha_hora_registro: same })]), REQUEST).ok,
    ).toBe(true);
  });

  it.each([
    ['otro participante', body([item(1)], { codigo_participante: 'P-FFFFFFFF' })],
    ['otro offset', body([item(1)], { offset: 20 })],
    ['otro limit', body([item(1)], { limit: 10 })],
    ['sin items', { ...body([]), items: undefined }],
    ['total negativo', body([], { total: -1 })],
    ['total no entero', body([item(1)], { total: 1.5 })],
    ['más items que el total', body([item(1), item(2)], { total: 1 })],
    ['página vacía dentro del total', body([], { total: 4 })],
    ['más items que el limit', body(Array.from({ length: 21 }, (_, n) => item(1, { id_entrada: `e-${n}` })), { total: 21 })],
    ['entrada sin texto', body([item(1, { contenido_texto: null })])],
    ['estado vacío', body([item(1, { estado_emocional: ' ' })])],
    ['código de estado inválido', body([item(1, { codigo_estado: 'ansioso' })])],
    ['nivel fuera de escala', body([item(1, { nivel_deseo_consumo: 6 })])],
    ['nivel con «no seguro»', body([item(1, { deseo_no_seguro: true })])],
    ['sin nivel ni «no seguro»', body([item(1, { nivel_deseo_consumo: null })])],
    ['fecha sin zona', body([item(1, { fecha_hora_registro: '2026-12-07T15:00:00' })])],
    ['conteo negativo', body([item(1, { conteo_palabras: -1 })])],
    ['ids repetidos', body([item(1), item(2, { id_entrada: id(1) })])],
    ['orden ascendente', body([item(2), item(1)])],
    ['cuerpo nulo', null],
    ['cuerpo lista', []],
  ])('rechaza entera una respuesta con %s', (_, data) => {
    expect(interpretParticipantDiary(data, REQUEST)).toEqual({ ok: false, status: S.INVALID_RESPONSE });
  });
});

describe('classifyDiaryError', () => {
  it.each([
    [httpError(400, { codigo: 'PARAMETRO_INVALIDO', mensaje: 'Los parámetros de la consulta del diario no son válidos.' }), S.INVALID_REQUEST, false],
    [httpError(401, { codigo: 'SESION_NO_ACTIVA', mensaje: '' }), S.UNAUTHENTICATED, false],
    [httpError(403, { codigo: 'ACCESO_DENEGADO', mensaje: 'No tiene permiso para consultar esta información.' }), S.DENIED, false],
    [httpError(404, { codigo: 'PARTICIPANTE_NO_DISPONIBLE', mensaje: 'El participante no está disponible.' }), S.NOT_AVAILABLE, false],
    [httpError(500, { codigo: 'ERROR_REGISTRO_AUDITORIA', mensaje: 'No fue posible registrar la acción en la bitácora de auditoría.' }), S.AUDIT_FAILURE, true],
    [httpError(503, { codigo: 'DIARIO_CONSULTA_NO_DISPONIBLE', mensaje: 'No fue posible consultar el diario en este momento.' }), S.UNAVAILABLE, true],
    [toApiError({}), S.CONNECTION_ERROR, true],
    [httpError(404, { message: 'Cannot GET' }), S.SERVER_ERROR, false],
    [httpError(500, { codigo: 'OTRO' }), S.SERVER_ERROR, true],
  ])('clasifica por estado y código (%#)', (error, status, canRetry) => {
    expect(classifyDiaryError(error)).toEqual({ status, message: error.mensaje, canRetry });
  });

  it('no depende del texto del mensaje', () => {
    expect(classifyDiaryError(httpError(500, { codigo: 'ERROR_REGISTRO_AUDITORIA', mensaje: 'otro texto' })).status).toBe(
      S.AUDIT_FAILURE,
    );
    expect(classifyDiaryError(httpError(500, { mensaje: 'auditoría' })).status).toBe(S.SERVER_ERROR);
  });
});

describe('diaryPagination', () => {
  const entries = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));

  it.each([
    ['diario vacío', { total: 0, offset: 0, entries: entries(0) }, { pageNumber: 1, pageCount: 1, from: 0, to: 0, back: false, forward: false }],
    ['una página', { total: 7, offset: 0, entries: entries(7) }, { pageNumber: 1, pageCount: 1, from: 1, to: 7, back: false, forward: false }],
    ['primera de varias', { total: 45, offset: 0, entries: entries(20) }, { pageNumber: 1, pageCount: 3, from: 1, to: 20, back: false, forward: true }],
    ['intermedia', { total: 45, offset: 20, entries: entries(20) }, { pageNumber: 2, pageCount: 3, from: 21, to: 40, back: true, forward: true }],
    ['última incompleta', { total: 45, offset: 40, entries: entries(5) }, { pageNumber: 3, pageCount: 3, from: 41, to: 45, back: true, forward: false }],
  ])('%s', (_, page, expected) => {
    const result = diaryPagination({ ...page, limit: 20 });

    expect(result).toMatchObject({
      total: page.total,
      pageNumber: expected.pageNumber,
      pageCount: expected.pageCount,
      range: { from: expected.from, to: expected.to },
      canGoBack: expected.back,
      canGoForward: expected.forward,
    });
  });
});
