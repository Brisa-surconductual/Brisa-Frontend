import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  THRESHOLD_BY_TYPE,
  THRESHOLD_EDITOR,
  THRESHOLD_GROUPS,
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_PARAMETERS,
  THRESHOLD_SAVE_RESULT as R,
} from '../types/thresholdSettings.js';
import {
  THRESHOLD_FIELD_ERROR,
  WEIGHTS_SUM_ERROR,
  buildUpdateBody,
  classifyLoadError,
  classifySaveError,
  createEntry,
  cutOrderError,
  interpretThresholds,
  interpretUpdate,
  isDraftDirty,
  mergeThresholdEntries,
  parseDecimalText,
  rangeError,
  sameThresholdValue,
  toDraft,
  updateDraft,
  validateDraft,
  validateJustification,
  weightsBalance,
} from './thresholdSettings.js';
import { SEED_VALUES, thresholdsResponse } from '../utils/thresholdSettingsTestData.js';

const P = THRESHOLD_BY_TYPE;
const httpError = (status, data = {}) => toApiError({ response: { status, data } });
const offline = () => toApiError(new Error('Network Error'));

describe('Catálogo de parámetros (RF-79)', () => {
  it('define exactamente los 13 tipos, en orden y sin repetir', () => {
    expect(THRESHOLD_PARAMETERS.map(({ type }) => type)).toEqual(Object.keys(SEED_VALUES));
    expect(new Set(THRESHOLD_GROUPS.flatMap(({ types }) => types))).toEqual(new Set(Object.keys(SEED_VALUES)));
    expect(THRESHOLD_GROUPS.flatMap(({ types }) => types)).toHaveLength(13);
  });

  it.each([
    ['CRAVING_ELEVADO', 1, 4, false],
    ['INACTIVIDAD', 1, 60, true],
    ['AUSENCIA_RUPTURA_RACHA', 2, 7, true],
    ['NIVEL_CRAVING_SOS', 1, 5, false],
    ['UMBRAL_TENDENCIA', 1, 100, false],
    ['RANGO_FRECUENCIA_DIARIA', 1, 200, true],
    ['MINIMO_ENTRADAS_ANALISIS', 1, 100, true],
    ['HORAS_ABANDONO_SESION', 1, 168, true],
  ])('%s: número entre %d y %d (entero: %s), como en M05', (type, min, max, integer) => {
    expect(P[type]).toMatchObject({ editor: THRESHOLD_EDITOR.NUMBER, min, max, integer });
  });

  it.each([
    ['PESOS_ADHERENCIA', THRESHOLD_EDITOR.WEIGHTS],
    ['PESOS_PROGRESO', THRESHOLD_EDITOR.WEIGHTS],
    ['CLASIFICACION_PROGRESO', THRESHOLD_EDITOR.PROGRESS_RANGES],
    ['PUNTAJE_EMOCIONAL', THRESHOLD_EDITOR.EMOTIONAL_SCORES],
    ['REFERENCIA_CUMPLIMIENTO_DIARIO', THRESHOLD_EDITOR.COMPLIANCE_REFERENCE],
  ])('%s usa el editor %s', (type, editor) => expect(P[type].editor).toBe(editor));

  it('los pesos tienen exactamente las claves del backend', () => {
    expect(P.PESOS_ADHERENCIA.keys).toEqual(['chat', 'diario', 'gamificacion', 'notificaciones']);
    expect(P.PESOS_PROGRESO.keys).toEqual(['consumo', 'adherencia', 'emocional']);
  });
});

describe('Números decimales sin redondeos silenciosos', () => {
  it.each([
    ['3', 3], ['3.5', 3.5], ['0.25', 0.25], ['007.50', 7.5], [' 12 ', 12],
  ])('«%s» → %d', (text, value) => expect(parseDecimalText(text)).toEqual({ ok: true, value }));

  it.each([
    ['', 'REQUIRED'], ['   ', 'REQUIRED'], ['3,5', 'FORMAT'], ['-1', 'FORMAT'], ['1e3', 'FORMAT'],
    ['abc', 'FORMAT'], ['.5', 'FORMAT'], ['5.', 'FORMAT'], ['Infinity', 'FORMAT'],
    ['0.12345678901234567890', 'PRECISION'], ['12345678901234567890', 'PRECISION'],
  ])('«%s» se rechaza (%s), no se convierte en otro número', (text, reason) =>
    expect(parseDecimalText(text)).toEqual({ ok: false, reason }));
});

describe('Suma exacta de pesos', () => {
  it('evita el error binario: 0.6 + 0.3 + 0.1 suma exactamente 1', () => {
    expect(0.6 + 0.3 + 0.1).not.toBe(1);
    expect(weightsBalance([0.6, 0.3, 0.1])).toMatchObject({ sum: '1', exact: true });
  });

  it('informa cuánto falta o sobra para 1', () => {
    expect(weightsBalance([0.5, 0.3, 0.1])).toMatchObject({ sum: '0.9', exact: false, over: false, missing: '0.1' });
    expect(weightsBalance([0.5, 0.3, 0.25])).toMatchObject({ sum: '1.05', exact: false, over: true, missing: '-0.05' });
    expect(weightsBalance([0.333, 0.333, 0.334]).exact).toBe(true);
  });
});

describe('Validación de los borradores (espejo de M05)', () => {
  const validate = (type, draft) => validateDraft(P[type], draft, SEED_VALUES[type]);

  it.each([
    ['CRAVING_ELEVADO', '1', 1], ['CRAVING_ELEVADO', '4', 4], ['CRAVING_ELEVADO', '3.5', 3.5],
    ['INACTIVIDAD', '60', 60], ['AUSENCIA_RUPTURA_RACHA', '2', 2], ['NIVEL_CRAVING_SOS', '4.5', 4.5],
    ['UMBRAL_TENDENCIA', '100', 100], ['RANGO_FRECUENCIA_DIARIA', '200', 200],
    ['MINIMO_ENTRADAS_ANALISIS', '1', 1], ['HORAS_ABANDONO_SESION', '168', 168],
  ])('%s acepta «%s»', (type, text, value) => expect(validate(type, text)).toEqual({ ok: true, value }));

  it.each([
    ['CRAVING_ELEVADO', '0.9', rangeError(1, 4)], ['CRAVING_ELEVADO', '4.01', rangeError(1, 4)],
    ['INACTIVIDAD', '0', rangeError(1, 60)], ['INACTIVIDAD', '61', rangeError(1, 60)],
    ['INACTIVIDAD', '7.5', THRESHOLD_FIELD_ERROR.INTEGER],
    ['AUSENCIA_RUPTURA_RACHA', '1', rangeError(2, 7)], ['AUSENCIA_RUPTURA_RACHA', '8', rangeError(2, 7)],
    ['NIVEL_CRAVING_SOS', '5.5', rangeError(1, 5)], ['UMBRAL_TENDENCIA', '100.5', rangeError(1, 100)],
    ['RANGO_FRECUENCIA_DIARIA', '201', rangeError(1, 200)], ['MINIMO_ENTRADAS_ANALISIS', '2.5', THRESHOLD_FIELD_ERROR.INTEGER],
    ['HORAS_ABANDONO_SESION', '169', rangeError(1, 168)], ['HORAS_ABANDONO_SESION', 'x', THRESHOLD_FIELD_ERROR.INTEGER_FORMAT],
    ['CRAVING_ELEVADO', '3,5', THRESHOLD_FIELD_ERROR.FORMAT], ['CRAVING_ELEVADO', '', THRESHOLD_FIELD_ERROR.REQUIRED],
  ])('%s rechaza «%s»', (type, text, error) => expect(validate(type, text)).toEqual({ ok: false, errors: { value: error } }));

  it('pesos: mayores que 0, suma exacta 1 y las mismas claves, en el orden recibido', () => {
    const ok = validate('PESOS_ADHERENCIA', { chat: '0.4', diario: '0.3', gamificacion: '0.2', notificaciones: '0.1' });
    expect(ok).toEqual({ ok: true, value: { chat: 0.4, diario: 0.3, gamificacion: 0.2, notificaciones: 0.1 } });
    expect(Object.keys(ok.value)).toEqual(Object.keys(SEED_VALUES.PESOS_ADHERENCIA));

    expect(validate('PESOS_PROGRESO', { consumo: '0.1', adherencia: '0.2', emocional: '0.7' }).ok).toBe(true);
    expect(validate('PESOS_PROGRESO', { consumo: '0.5', adherencia: '0.4', emocional: '0.2' }))
      .toEqual({ ok: false, errors: { form: WEIGHTS_SUM_ERROR } });
    expect(validate('PESOS_PROGRESO', { consumo: '0', adherencia: '0.8', emocional: '0.2' }))
      .toEqual({ ok: false, errors: { consumo: THRESHOLD_FIELD_ERROR.POSITIVE } });
    expect(validate('PESOS_PROGRESO', { consumo: '', adherencia: '0.8', emocional: '0.2' }))
      .toEqual({ ok: false, errors: { consumo: THRESHOLD_FIELD_ERROR.REQUIRED } });
  });

  it('pesos: no normaliza ni redondea; 0.30 se envía como 0.3 y la suma inválida no se corrige', () => {
    const result = validate('PESOS_PROGRESO', { consumo: '0.40', adherencia: '0.30', emocional: '0.30' });
    expect(result).toEqual({ ok: true, value: { consumo: 0.4, adherencia: 0.3, emocional: 0.3 } });
    expect(validate('PESOS_PROGRESO', { consumo: '0.4', adherencia: '0.4', emocional: '0.1' }).ok).toBe(false);
  });

  it('clasificación: tres cortes internos generan cuatro rangos contiguos de 0 a 100', () => {
    expect(validate('CLASIFICACION_PROGRESO', { cut0: '20', cut1: '45.5', cut2: '80' })).toEqual({
      ok: true,
      value: [
        { nivel: 'INICIAL', min: 0, max: 20 },
        { nivel: 'EN_AVANCE', min: 20, max: 45.5 },
        { nivel: 'AVANZADO', min: 45.5, max: 80 },
        { nivel: 'COMPLETADO', min: 80, max: 100 },
      ],
    });
  });

  it.each([
    [{ cut0: '0', cut1: '50', cut2: '75' }, { cut0: THRESHOLD_FIELD_ERROR.CUT_RANGE }],
    [{ cut0: '25', cut1: '50', cut2: '100' }, { cut2: THRESHOLD_FIELD_ERROR.CUT_RANGE }],
    [{ cut0: '50', cut1: '50', cut2: '75' }, { cut1: cutOrderError(50) }],
    [{ cut0: '60', cut1: '50', cut2: '75' }, { cut1: cutOrderError(60) }],
    [{ cut0: '25', cut1: '', cut2: '75' }, { cut1: THRESHOLD_FIELD_ERROR.REQUIRED }],
  ])('clasificación rechaza solapamientos, límites fuera de (0, 100) o vacíos: %j', (draft, errors) =>
    expect(validate('CLASIFICACION_PROGRESO', draft)).toEqual({ ok: false, errors }));

  it('clasificación: siempre COMPLETADO (contrato de M08), nunca CONSOLIDADO', () => {
    const { value } = validate('CLASIFICACION_PROGRESO', { cut0: '25', cut1: '50', cut2: '75' });
    expect(value.map(({ nivel }) => nivel)).toEqual(['INICIAL', 'EN_AVANCE', 'AVANZADO', 'COMPLETADO']);
  });

  it('puntajes emocionales: 0 a 100 y conserva exactamente las claves del backend', () => {
    const draft = { MOTIVADO: '100', NEUTRO: '0', IRRITABLE: '40.5', TRISTE: '30', ANSIOSO: '20' };
    const result = validate('PUNTAJE_EMOCIONAL', draft);
    expect(result).toEqual({ ok: true, value: { MOTIVADO: 100, NEUTRO: 0, IRRITABLE: 40.5, TRISTE: 30, ANSIOSO: 20 } });
    expect(Object.keys(result.value)).toEqual(Object.keys(SEED_VALUES.PUNTAJE_EMOCIONAL));

    expect(validate('PUNTAJE_EMOCIONAL', { ...draft, TRISTE: '101' }))
      .toEqual({ ok: false, errors: { TRISTE: rangeError(0, 100) } });
    // Una clave ajena al valor vigente no se envía.
    expect(validate('PUNTAJE_EMOCIONAL', { ...draft, NUEVO: '50' }).value).not.toHaveProperty('NUEVO');
  });

  it('referencia de cumplimiento: solo OPTIMO o MINIMO', () => {
    expect(validate('REFERENCIA_CUMPLIMIENTO_DIARIO', 'MINIMO')).toEqual({ ok: true, value: 'MINIMO' });
    expect(validate('REFERENCIA_CUMPLIMIENTO_DIARIO', 'MAXIMO'))
      .toEqual({ ok: false, errors: { value: THRESHOLD_FIELD_ERROR.REFERENCE } });
    expect(validate('REFERENCIA_CUMPLIMIENTO_DIARIO', '').ok).toBe(false);
  });

  it('justificación: opcional, recortada y de hasta 500 caracteres', () => {
    expect(validateJustification('  Acordado con psicología  ')).toEqual({ ok: true, value: 'Acordado con psicología' });
    expect(validateJustification('')).toEqual({ ok: true, value: '' });
    expect(validateJustification('a'.repeat(500)).ok).toBe(true);
    expect(validateJustification('a'.repeat(501))).toEqual({ ok: false, error: THRESHOLD_FIELD_ERROR.JUSTIFICATION });
  });
});

describe('Borradores', () => {
  it('se derivan del valor vigente sin modificarlo', () => {
    expect(toDraft(P.CRAVING_ELEVADO, 3)).toBe('3');
    expect(toDraft(P.PESOS_PROGRESO, SEED_VALUES.PESOS_PROGRESO)).toEqual({ consumo: '0.4', adherencia: '0.4', emocional: '0.2' });
    expect(toDraft(P.CLASIFICACION_PROGRESO, SEED_VALUES.CLASIFICACION_PROGRESO)).toEqual({ cut0: '25', cut1: '50', cut2: '75' });
    expect(toDraft(P.REFERENCIA_CUMPLIMIENTO_DIARIO, 'OPTIMO')).toBe('OPTIMO');
  });

  it('solo se editan los campos existentes', () => {
    const draft = toDraft(P.PUNTAJE_EMOCIONAL, SEED_VALUES.PUNTAJE_EMOCIONAL);
    expect(updateDraft(P.PUNTAJE_EMOCIONAL, draft, 'TRISTE', '35').TRISTE).toBe('35');
    expect(updateDraft(P.PUNTAJE_EMOCIONAL, draft, 'INVENTADO', '35')).toBe(draft);
    expect(updateDraft(P.INACTIVIDAD, '7', 'value', '8')).toBe('8');
  });

  it('un borrador distinto es un cambio sin guardar', () => {
    const entry = createEntry({ type: 'INACTIVIDAD', value: 7, unit: 'dias', updatedAt: '2026-12-01T12:00:00Z' });
    expect(isDraftDirty(entry)).toBe(false);
    expect(isDraftDirty({ ...entry, draft: '8' })).toBe(true);
  });
});

describe('Respuesta del GET', () => {
  it('acepta los 13 parámetros y los entrega en el orden del catálogo, inmutables', () => {
    const data = thresholdsResponse();
    data.items.reverse();
    const result = interpretThresholds(data);

    expect(result.ok).toBe(true);
    expect(result.items.map(({ type }) => type)).toEqual(Object.keys(SEED_VALUES));
    const progress = result.items.find(({ type }) => type === 'CLASIFICACION_PROGRESO');
    expect(progress).toMatchObject({ unit: 'porcentaje', updatedAt: '2026-12-01T12:00:00.000Z' });
    expect(Object.isFrozen(progress.value[0])).toBe(true);
  });

  it('la copia es independiente del cuerpo recibido', () => {
    const data = thresholdsResponse();
    const { items } = interpretThresholds(data);
    data.items[8].valor.chat = 0.9;
    expect(items[8].value.chat).toBe(0.5);
  });

  const broken = (change) => {
    const data = thresholdsResponse();
    change(data);
    return interpretThresholds(data);
  };

  it.each([
    ['sin items', (d) => delete d.items],
    ['incompleta (12)', (d) => d.items.pop()],
    ['con un tipo extra (14)', (d) => d.items.push({ ...d.items[0], tipo_umbral: 'OTRO' })],
    ['con un tipo duplicado', (d) => { d.items[1] = { ...d.items[0] }; }],
    ['con un tipo desconocido', (d) => { d.items[0].tipo_umbral = 'OTRO'; }],
    ['con un número como texto', (d) => { d.items[0].valor = '3'; }],
    ['con pesos sin una clave', (d) => { delete d.items[8].valor.chat; }],
    ['con pesos con una clave extra', (d) => { d.items[9].valor.extra = 0; }],
    ['con niveles fuera de orden', (d) => d.items[4].valor.reverse()],
    ['con CONSOLIDADO en lugar de COMPLETADO', (d) => { d.items[4].valor[3].nivel = 'CONSOLIDADO'; }],
    ['con puntajes vacíos', (d) => { d.items[10].valor = {}; }],
    ['con un código emocional inválido', (d) => { d.items[10].valor = { 'no valido': 1 }; }],
    ['con una referencia desconocida', (d) => { d.items[11].valor = 'MAXIMO'; }],
    ['sin unidad', (d) => { d.items[0].unidad_medida = ''; }],
    ['con fecha sin zona horaria', (d) => { d.items[0].fecha_actualizacion = '2026-12-01T12:00:00'; }],
    ['con un item nulo', (d) => { d.items[0] = null; }],
  ])('se rechaza completa si llega %s', (_, change) => expect(broken(change)).toEqual({ ok: false }));

  it('se rechaza si no es un objeto', () => {
    expect(interpretThresholds(null)).toEqual({ ok: false });
    expect(interpretThresholds([])).toEqual({ ok: false });
  });
});

describe('Respuesta del PATCH', () => {
  const body = {
    tipo_umbral: 'CRAVING_ELEVADO',
    valor_anterior: 3,
    valor_vigente: 4,
    unidad_medida: 'puntaje',
    cambio_aplicado: true,
  };

  it('confirma cambio aplicado o valor ya vigente', () => {
    expect(interpretUpdate(body, 'CRAVING_ELEVADO')).toEqual({ ok: true, applied: true, current: 4, previous: 3, unit: 'puntaje' });
    expect(interpretUpdate({ ...body, valor_vigente: 3, cambio_aplicado: false }, 'CRAVING_ELEVADO'))
      .toMatchObject({ ok: true, applied: false, current: 3 });
  });

  it.each([
    ['de otro tipo', { ...body, tipo_umbral: 'INACTIVIDAD' }],
    ['sin cambio_aplicado booleano', { ...body, cambio_aplicado: 'true' }],
    ['con valor de otra forma', { ...body, valor_vigente: '4' }],
    ['sin unidad', { ...body, unidad_medida: undefined }],
  ])('no confirma nada si llega %s', (_, data) => expect(interpretUpdate(data, 'CRAVING_ELEVADO')).toEqual({ ok: false }));
});

describe('Cuerpo del PATCH', () => {
  it('envía valor nuevo, valor anterior esperado y, si existe, la justificación', () => {
    expect(buildUpdateBody(4, 3, 'Acordado con psicología')).toEqual({
      valor_nuevo: 4,
      valor_anterior_esperado: 3,
      justificacion_cambio: 'Acordado con psicología',
    });
    expect(buildUpdateBody(4, 3, '')).toEqual({ valor_nuevo: 4, valor_anterior_esperado: 3 });
  });

  it('nunca incluye identificadores de usuario o participante', () => {
    const text = JSON.stringify(buildUpdateBody(SEED_VALUES.PUNTAJE_EMOCIONAL, SEED_VALUES.PUNTAJE_EMOCIONAL, 'x'));
    expect(text).not.toMatch(/usuario|participante|estudiante/i);
  });
});

describe('Combinación de una lectura nueva con la pantalla', () => {
  const fresh = (value, updatedAt = '2026-12-02T12:00:00Z') => ({ type: 'INACTIVIDAD', value, unit: 'dias', updatedAt });
  const base = createEntry(fresh(7, '2026-12-01T12:00:00Z'));

  it('un parámetro sin cambios toma el valor del servidor y conserva un aviso de éxito', () => {
    const success = { result: R.APPLIED, message: '', needsReload: false };
    const [entry] = mergeThresholdEntries([{ ...base, feedback: success }], [fresh(9)]);
    expect(entry).toMatchObject({ original: 9, draft: '9', updatedAt: '2026-12-02T12:00:00Z', feedback: success });
  });

  it('un parámetro con cambios sin guardar conserva su borrador Y su valor de referencia', () => {
    const editing = { ...base, draft: '10' };
    const [entry] = mergeThresholdEntries([editing], [fresh(9)]);
    expect(entry).toBe(editing);
    expect(entry.original).toBe(7);
  });

  it('un parámetro bloqueado (conflicto) toma el valor vigente y descarta el borrador', () => {
    const blocked = { ...base, draft: '10', feedback: classifySaveError(httpError(409, { codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL' })) };
    const [entry] = mergeThresholdEntries([blocked], [fresh(9)]);
    expect(entry).toMatchObject({ original: 9, draft: '9', feedback: { result: R.RELOADED, needsReload: false } });
  });

  it('sin pantalla previa crea todos los parámetros', () => {
    expect(mergeThresholdEntries(null, [fresh(7)])[0]).toMatchObject({ original: 7, draft: '7', justification: '' });
  });

  it('compara valores JSON sin importar el orden de las claves', () => {
    expect(sameThresholdValue({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(sameThresholdValue([1, 2], [2, 1])).toBe(false);
  });
});

describe('Errores', () => {
  it.each([
    [offline(), L.CONNECTION_ERROR, true],
    [httpError(401), L.UNAUTHENTICATED, false],
    [httpError(403, { mensaje: 'Sin permiso.' }), L.DENIED, false],
    [httpError(503, { codigo: 'M05_NO_DISPONIBLE', mensaje: 'El módulo de seguimiento no se encuentra disponible en este momento.' }), L.UNAVAILABLE, true],
    [httpError(500), L.SERVER_ERROR, true],
  ])('GET: %#', (error, status, canRetry) => expect(classifyLoadError(error)).toMatchObject({ status, canRetry }));

  it('GET: conserva el mensaje del backend tal cual', () => {
    const mensaje = 'El módulo de seguimiento no se encuentra disponible en este momento.';
    expect(classifyLoadError(httpError(503, { mensaje })).message).toBe(mensaje);
  });

  it.each([
    [httpError(400, { codigo: 'VALOR_UMBRAL_INVALIDO', message: 'El valor ingresado no es válido para este umbral. Verifique el rango permitido.' }), R.INVALID_VALUE, false],
    [httpError(400, { codigo: 'CONFIGURACION_SOLO_GLOBAL', message: 'Solo global.' }), R.REJECTED, false],
    [httpError(401), R.UNAUTHENTICATED, false],
    [httpError(403, { codigo: 'CSRF_TOKEN_INVALIDO', mensaje: 'Token inválido.' }), R.DENIED, false],
    [httpError(404, { codigo: 'TIPO_UMBRAL_NO_EXISTE', message: 'El tipo de umbral seleccionado no existe.' }), R.NOT_FOUND, true],
    [httpError(409, { codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL', message: 'El valor del parámetro cambió; recargue y vuelva a intentarlo.' }), R.CONFLICT, true],
    [httpError(500, { codigo: 'ERROR_GUARDAR_UMBRAL', message: 'No fue posible guardar.' }), R.SERVER_ERROR, true],
    [httpError(503, { codigo: 'M05_NO_DISPONIBLE', mensaje: 'No disponible.' }), R.SERVER_ERROR, true],
    [offline(), R.CONNECTION_ERROR, true],
  ])('PATCH: %#', (error, result, reload) =>
    expect(classifySaveError(error)).toMatchObject({ result, needsReload: reload }));

  it('PATCH: conserva el texto exacto del backend (campo message)', () => {
    const message = 'El valor del parámetro cambió; recargue y vuelva a intentarlo.';
    expect(classifySaveError(httpError(409, { codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL', message })).message).toBe(message);
  });
});
