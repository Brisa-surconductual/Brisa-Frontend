import { describe, expect, it } from 'vitest';

import { ALERT_HISTORY_OUTCOME, PROFILE_OUTCOME, TRACKING_OUTCOME } from '../types/participantTracking.js';
import { formatAuditTimestamp } from '../utils/formatAuditTimestamp.js';
import { adherenceLabel, progressLevelLabel } from '../utils/trackingLabels.js';

import { hasActiveSummaryMismatch } from './alertHistory.js';
import { interpretAlertHistoryResponse } from './alertHistoryResponse.js';
import { interpretProfileResponse } from './trackingProfileResponse.js';
import { interpretTrackingResponse } from './trackingResponse.js';

/*
 * RF-77: integración del seguimiento real de M05 con M-8. Las respuestas
 * imitan lo que entrega `SeguimientoIndividualAdapter` del backend
 * (develop): adherencia como fracción (71,9 → 0.719, con cuatro
 * decimales), CONSOLIDADO ya convertido en COMPLETADO, NO_CLASIFICABLE y
 * la unidad sin participación como `null`, tendencia NO_CALCULADA por
 * defecto, alertas de craving sin estado de señal como PENDIENTE y fechas
 * ISO en UTC. Códigos y datos sintéticos.
 */
const CODE = 'A7K2Q9';
const CRAVING = Object.freeze({
  id_alerta: '7f0c2a52-3b1e-4c43-9d55-0a2b9f6e1c01',
  tipo_alerta: 'CRAVING_ELEVADO',
  fecha_generacion: '2026-12-10T03:15:00.000Z',
  estado_resolucion: 'PENDIENTE',
});
const INACTIVITY = Object.freeze({
  id_alerta: '7f0c2a52-3b1e-4c43-9d55-0a2b9f6e1c02',
  tipo_alerta: 'INACTIVIDAD',
  fecha_generacion: '2026-12-12T12:30:00.000Z',
  estado_resolucion: 'ACTIVA',
});

const state = (estado, fecha = '2026-12-18T15:00:00.000Z') => ({ estado, fecha_ultimo_calculo: fecha });

const profile = (changes = {}) => ({
  codigo_participante: CODE,
  indicadores_adherencia: { tasa_adherencia: 0.719, dias_con_registro: 23 },
  indicadores_progreso: { nivel_progreso: 'COMPLETADO', unidades_completadas: 4 },
  tendencia_consumo: 'NO_CALCULADA',
  alertas_activas: [CRAVING, INACTIVITY],
  fecha_actualizacion: '2026-12-19T13:05:00.000Z',
  estados_indicadores: {
    tasa_adherencia: state('ACTUALIZADO'),
    dias_con_registro: null,
    tendencia_consumo: state('ERROR_CALCULO'),
    nivel_progreso: state('DESACTUALIZADO', null),
  },
  modo_consulta: 'SOLO_LECTURA',
  ...changes,
});

const interpretProfile = (data) => interpretProfileResponse(data, { code: CODE });

describe('RF-77: ficha (RF-128) con la forma real de M05', () => {
  it('presenta nivel, adherencia con su decimal, tendencia, fecha y alertas tal como llegan', () => {
    const result = interpretProfile(profile());

    expect(result.outcome).toBe(PROFILE_OUTCOME.OK);
    expect(progressLevelLabel(result.profile.progressLevel)).toBe('Completado');
    expect(result.profile.adherence).toBe(0.719);
    expect(adherenceLabel(result.profile.adherence)).toBe('71,9 %');
    expect(result.profile.trend).toBe('NO_CALCULADA');
    expect(result.profile.completedUnits).toBe(4);
    // 13:05 UTC son las 8:05 en Colombia.
    expect(formatAuditTimestamp(result.profile.updatedAt)).toBe('19 de dic de 2026, 08:05');
    expect(result.profile.activeAlerts.map(({ status }) => status)).toEqual(['PENDIENTE', 'ACTIVA']);
  });

  it.each([
    [0, '0 %'],
    [0.719, '71,9 %'],
    [1, '100 %'],
  ])('adherencia %s: fracción de M-8 sin volver a dividirla (%s)', (fraction, label) => {
    const result = interpretProfile(profile({ indicadores_adherencia: { tasa_adherencia: fraction, dias_con_registro: 0 } }));

    expect(result.profile.adherence).toBe(fraction);
    expect(adherenceLabel(result.profile.adherence)).toBe(label);
  });

  it('una adherencia en escala 0–100 no se acepta como fracción', () => {
    expect(interpretProfile(profile({ indicadores_adherencia: { tasa_adherencia: 71.9, dias_con_registro: 0 } })).outcome)
      .toBe(PROFILE_OUTCOME.INVALID);
  });

  it('sin clasificar o sin participación (null): no disponible, nunca «Inicial» ni cero', () => {
    const result = interpretProfile(profile({
      indicadores_adherencia: { tasa_adherencia: null, dias_con_registro: null },
      indicadores_progreso: { nivel_progreso: null, unidades_completadas: 0 },
    }));

    expect(result.profile.progressLevel).toBeNull();
    expect(progressLevelLabel(result.profile.progressLevel)).toBe('No disponible');
    expect(adherenceLabel(result.profile.adherence)).toBe('No disponible');
    expect(result.profile.daysWithRecord).toBeNull();
  });

  it('estados de RF-56: avisa los que no están al día, con la fecha que entrega el backend', () => {
    const result = interpretProfile(profile());

    expect(result.profile.states).toEqual({ trend: 'ERROR_CALCULO', level: 'DESACTUALIZADO' });
    // ACTUALIZADO no se avisa; una fecha null no se inventa.
    expect(result.profile.calculatedAt).toEqual({ trend: '2026-12-18T15:00:00.000Z' });
  });

  it.each([
    ['CALCULANDO'],
    ['ERROR_CALCULO'],
    ['DESACTUALIZADO'],
  ])('%s conserva la fecha del último cálculo correcto', (estado) => {
    const result = interpretProfile(profile({ estados_indicadores: { nivel_progreso: state(estado) } }));

    expect(result.profile.states).toEqual({ level: estado });
    expect(result.profile.calculatedAt).toEqual({ level: '2026-12-18T15:00:00.000Z' });
  });

  it('una fecha de cálculo sin zona o inválida se omite', () => {
    const result = interpretProfile(profile({
      estados_indicadores: { nivel_progreso: state('ERROR_CALCULO', '2026-12-18 15:00'), tasa_adherencia: state('CALCULANDO', 'x') },
    }));

    expect(result.profile.states).toEqual({ level: 'ERROR_CALCULO', adherence: 'CALCULANDO' });
    expect(result.profile.calculatedAt).toBeUndefined();
  });

  it('204: sin perfil, que no es un error', () => {
    expect(interpretProfile(null)).toEqual({ outcome: PROFILE_OUTCOME.NO_PROFILE, code: CODE, profile: null });
  });

  it('una respuesta de otro participante no deja ningún dato', () => {
    expect(interpretProfile(profile({ codigo_participante: 'B8M3R1' }))).toEqual({ outcome: PROFILE_OUTCOME.INCONSISTENT });
  });

  it('no expone identificadores internos ni campos ajenos al contrato', () => {
    const result = interpretProfile(profile({ id_usuario: '0b7f6a4c-0000-4000-8000-000000000000', correo: 'x@example.com' }));

    expect(JSON.stringify(result)).not.toMatch(/id_usuario|0b7f6a4c|@/u);
  });
});

describe('RF-77: listado por cohorte (RF-142) con la forma real de M05', () => {
  const entry = (changes = {}) => ({
    codigo_participante: CODE,
    nivel_progreso: 'COMPLETADO',
    tasa_adherencia: 0.719,
    alertas_activas: 2,
    alertas_atendidas: 1,
    alertas_resueltas: 3,
    tipos_alerta_activa: ['CRAVING_ELEVADO', 'INACTIVIDAD'],
    estado_adherencia: state('DESACTUALIZADO'),
    estado_nivel: null,
    ...changes,
  });
  const page = (items) => ({ items, total: items.length, offset: 0, limit: 20 });

  it('conserva nivel, fracción de adherencia, alertas activas, atendidas y resueltas y el estado con su fecha', () => {
    const result = interpretTrackingResponse(page([entry(), entry({ codigo_participante: 'B8M3R1', nivel_progreso: null, tasa_adherencia: null, alertas_activas: 0, alertas_atendidas: 0, alertas_resueltas: 0, tipos_alerta_activa: [], estado_adherencia: null })]));

    expect(result.outcome).toBe(TRACKING_OUTCOME.OK);
    expect(result.entries[0]).toMatchObject({
      progressLevel: 'COMPLETADO',
      adherence: 0.719,
      activeAlertCount: 2,
      attendedAlertCount: 1,
      resolvedAlertCount: 3,
      states: { adherence: 'DESACTUALIZADO' },
      calculatedAt: { adherence: '2026-12-18T15:00:00.000Z' },
    });
    expect(adherenceLabel(result.entries[0].adherence)).toBe('71,9 %');
    expect(result.entries[1]).toMatchObject({ progressLevel: null, adherence: null, resolvedAlertCount: 0 });
    expect(result.entries[1].states).toBeUndefined();
  });

  it('un código repetido en el lote es una respuesta mezclada', () => {
    expect(interpretTrackingResponse(page([entry(), entry()])).outcome).toBe(TRACKING_OUTCOME.INVALID);
  });
});

describe('RF-77: historial de alertas (RF-129) frente al resumen de la ficha', () => {
  const history = (items, changes = {}) => ({
    modo_consulta: 'SOLO_LECTURA',
    total: items.length,
    offset: 0,
    limit: 20,
    items,
    ...changes,
  });
  const item = (alert, fuente, estado, resolucion = null) => ({
    ...alert,
    fuente_alerta: fuente,
    estado_resolucion: estado,
    fecha_resolucion: resolucion,
  });
  const ITEMS = [
    item(CRAVING, 'RF-63', 'PENDIENTE'),
    item(INACTIVITY, 'RF-68', 'ACTIVA'),
    item({ ...INACTIVITY, id_alerta: 'r-1', fecha_generacion: '2026-11-02T12:00:00.000Z' }, 'RF-68', 'RESUELTA'),
    item({ ...CRAVING, id_alerta: 'a-1', fecha_generacion: '2026-11-20T02:00:00.000Z' }, 'RF-63', 'ATENDIDA', '2026-11-21T14:00:00.000Z'),
  ];

  it('conserva los cuatro estados, de la más reciente a la más antigua', () => {
    const result = interpretAlertHistoryResponse(history(ITEMS));

    expect(result.outcome).toBe(ALERT_HISTORY_OUTCOME.OK);
    expect(result.alerts.map(({ status }) => status)).toEqual(['ACTIVA', 'PENDIENTE', 'ATENDIDA', 'RESUELTA']);
    expect(result.page).toEqual({ total: 4, offset: 0, limit: 20, count: 4 });
  });

  it('el resumen con una PENDIENTE y una ACTIVA coincide con el historial: sin aviso de desfase', () => {
    const summary = interpretProfile(profile()).profile.activeAlerts;
    const { alerts } = interpretAlertHistoryResponse(history(ITEMS));

    expect(hasActiveSummaryMismatch(summary, alerts)).toBe(false);
  });

  it('204: sin ninguna alerta', () => {
    expect(interpretAlertHistoryResponse(null).outcome).toBe(ALERT_HISTORY_OUTCOME.EMPTY);
  });

  it('página fuera de rango (items vacíos, total conservado) no es ausencia de alertas', () => {
    expect(interpretAlertHistoryResponse(history([], { total: 4, offset: 20 })).outcome).toBe(ALERT_HISTORY_OUTCOME.OUT_OF_RANGE);
  });
});
