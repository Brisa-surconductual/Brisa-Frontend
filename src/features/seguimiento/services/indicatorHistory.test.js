import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  CLOSURE_PENDING_MESSAGE,
  EMPTY_MESSAGE,
  IN_PROGRESS_MESSAGE,
  closedUnit,
  emptyHistory,
  history,
  openUnit,
  programHistory,
  withoutData,
} from '../test-utils/indicatorHistoryFixtures.js';
import {
  CAUSE_TEXT,
  HISTORY_CAUSE,
  HISTORY_INDICATOR as I,
  HISTORY_LOAD_STATUS as L,
  UNKNOWN_CAUSE_TEXT,
} from '../types/indicatorHistory.js';

import {
  classifyHistoryError,
  interpretHistory,
  isValidHistoryResponse,
  toHistoryErrorDisplay,
} from './indicatorHistory.js';

const view = (data, indicator = data.indicador, lastUnits = null) => {
  const result = interpretHistory(data, { indicator, lastUnits });
  expect(result.ok).toBe(true);
  return result.view;
};

const valid = (data, indicator = data.indicador, lastUnits = null) =>
  isValidHistoryResponse(data, { indicator, lastUnits });

const single = (indicator, unit) => history(indicator, [unit]);

describe('isValidHistoryResponse: contrato (RF-71, RF-76)', () => {
  it.each(Object.values(I))('acepta la forma de %s con unidades cerradas y abierta', (indicator) => {
    expect(valid(programHistory(indicator))).toBe(true);
  });

  it.each(Object.values(I))('acepta el histórico vacío de %s', (indicator) => {
    expect(valid(emptyHistory(indicator))).toBe(true);
  });

  it('rechaza la respuesta de otro indicador (no se mezclan consultas)', () => {
    expect(valid(programHistory('CONSUMO'), 'ADHERENCIA')).toBe(false);
  });

  it('rechaza más unidades de las pedidas con «Últimas 4 unidades»', () => {
    const data = history('CRAVING', [1, 2, 3, 4].map((n) => closedUnit('CRAVING', n)));
    data.unidades.push(closedUnit('CRAVING', 5, { id_unidad_temporal: 'u-5' }));

    expect(valid(data, 'CRAVING', 4)).toBe(false);
    expect(valid(data, 'CRAVING', null)).toBe(true);
  });

  const C = (overrides) => single('CONSUMO', closedUnit('CONSUMO', 1, overrides));
  const A = (overrides) => single('ADHERENCIA', closedUnit('ADHERENCIA', 1, overrides));
  const P = (overrides) => single('PROGRESO', closedUnit('PROGRESO', 1, overrides));
  const K = (overrides) => single('CRAVING', closedUnit('CRAVING', 1, overrides));
  const E = (overrides) => single('ESTADO_EMOCIONAL', closedUnit('ESTADO_EMOCIONAL', 1, overrides));

  it.each([
    ['nulo', null],
    ['un arreglo', []],
    ['sin unidades', { indicador: 'CONSUMO', mensaje: null }],
    ['mensaje vacío', { indicador: 'CONSUMO', unidades: [], mensaje: '  ' }],
    ['unidad no objeto', history('CONSUMO', ['u-1'])],
    ['ids repetidos', history('CONSUMO', [closedUnit('CONSUMO', 1), closedUnit('CONSUMO', 2, { id_unidad_temporal: 'u-1' })])],
    ['sin id', C({ id_unidad_temporal: '' })],
    ['orden 0', C({ orden_unidad: 0 })],
    ['orden decimal', C({ orden_unidad: 1.5 })],
    ['nombre no texto', C({ nombre_unidad: null })],
    ['fecha con hora', C({ fecha_inicio_unidad: '2026-11-02T05:00:00Z' })],
    ['fecha imposible', C({ fecha_fin_unidad: '2026-02-30' })],
    ['inicio después del fin', C({ fecha_inicio_unidad: '2026-11-09', fecha_fin_unidad: '2026-11-08' })],
    ['tipo de valor desconocido', C({ tipo_valor: 'ESTIMADO' })],
    ['estado desconocido', C({ estado: 'PARCIAL' })],
    ['CALCULADA sin valor', C({ valor: null })],
    ['NO_CALCULADA con valor', C({ estado: 'NO_CALCULADA', causa: 'DATOS_INSUFICIENTES' })],
    ['NO_CALCULADA sin causa', C({ ...withoutData('CONSUMO'), causa: null })],
    ['CALCULADA con causa', C({ causa: 'DATOS_INSUFICIENTES' })],
    ['valor de texto', C({ valor: '12.5' })],
    ['consumo negativo', C({ valor: -1 })],
    ['consumo sin tendencia', C({ tendencia: undefined })],
    ['tendencia desconocida', C({ tendencia: 'BAJA' })],
    ['adherencia mayor a 100', A({ valor: 100.1 })],
    ['adherencia en fracción no numérica', A({ valor: Number.NaN })],
    ['craving menor a 1', K({ valor: 0 })],
    ['craving mayor a 5', K({ valor: 5.5 })],
    ['puntaje mayor a 100', P({ valor: 101 })],
    ['nivel desconocido', P({ nivel: 'EXPERTO' })],
    ['sin participación con nivel', P({ sin_participacion: true, nivel: 'INICIAL', valor: 0 })],
    ['sin la marca de participación', P({ sin_participacion: undefined })],
    ['emoción con valor numérico', E({ valor: 60 })],
    ['emoción sin distribución', E({ distribucion: undefined })],
    ['porcentaje fuera de rango', E({ distribucion: [{ codigo: 'ANSIOSO', etiqueta: 'Con ansiedad', porcentaje: 120 }] })],
    ['etiqueta vacía', E({ estados_predominantes: [{ codigo: 'ANSIOSO', etiqueta: '' }] })],
    ['predominante fuera de la distribución', E({ estados_predominantes: [{ codigo: 'TRISTE', etiqueta: 'Triste' }] })],
    ['códigos repetidos', E({ estados_predominantes: [{ codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' }, { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' }] })],
    ['distribución sin predominantes', E({ estados_predominantes: [], estado: 'NO_CALCULADA', causa: 'DATOS_INSUFICIENTES' })],
  ])('rechaza la respuesta completa: %s', (_name, data) => {
    const indicator = data?.indicador ?? 'CONSUMO';
    expect(valid(data, indicator)).toBe(false);
    expect(interpretHistory(data, { indicator })).toEqual({ ok: false });
  });
});

describe('interpretHistory: unidades', () => {
  it('conserva el orden del backend, aunque el orden de unidad se repita entre cronogramas', () => {
    const data = history('ADHERENCIA', [
      closedUnit('ADHERENCIA', 2, { id_unidad_temporal: 'anterior-2' }),
      closedUnit('ADHERENCIA', 1),
      closedUnit('ADHERENCIA', 2),
    ]);

    expect(view(data).units.map((unit) => unit.id)).toEqual(['anterior-2', 'u-1', 'u-2']);
    expect(view(data).chart.columns.map((column) => column.axisLabel)).toEqual(['2', '1', '2']);
  });

  it('distingue definitivo de provisional, con el mensaje del backend tal cual', () => {
    const units = view(programHistory('ADHERENCIA')).units;

    expect(units.map((unit) => unit.valueTypeText)).toEqual([
      'Definitivo',
      'Definitivo',
      'Definitivo',
      'Provisional',
    ]);
    expect(units[0].message).toBeNull();
    expect(units[3]).toMatchObject({ provisional: true, message: IN_PROGRESS_MESSAGE });
  });

  it('una unidad abierta con valor provisional lo muestra (no se oculta lo recibido)', () => {
    const unit = view(single('ADHERENCIA', openUnit('ADHERENCIA', 2, { valor: 71.9 }))).units[0];

    expect(unit).toMatchObject({ available: true, valueText: '71,9 %', provisional: true });
  });

  it('una unidad cerrada sin puntaje sigue apareciendo, con estado y causa explicada', () => {
    const data = single(
      'PROGRESO',
      closedUnit('PROGRESO', 1, {
        ...withoutData('PROGRESO', HISTORY_CAUSE.SOURCE_INDICATORS_UNAVAILABLE),
        nivel: null,
      }),
    );
    const unit = view(data).units[0];

    expect(unit).toMatchObject({
      available: false,
      valueText: null,
      valueTypeText: 'Definitivo',
      cause: 'INDICADORES_FUENTE_NO_DISPONIBLES',
      causeText: CAUSE_TEXT.INDICADORES_FUENTE_NO_DISPONIBLES,
    });
    expect(unit.details).toEqual([]);
  });

  it('una unidad pendiente de cierre se presenta provisional, con su mensaje y causa', () => {
    const data = history('PROGRESO', [
      closedUnit('PROGRESO', 1),
      openUnit('PROGRESO', 2, {
        ...withoutData('PROGRESO', HISTORY_CAUSE.CLOSURE_PENDING),
        nivel: null,
        mensaje: CLOSURE_PENDING_MESSAGE,
      }),
    ]);
    const unit = view(data).units[1];

    expect(unit).toMatchObject({
      provisional: true,
      available: false,
      causeText: CAUSE_TEXT.CIERRE_PENDIENTE,
      message: CLOSURE_PENDING_MESSAGE,
    });
  });

  it('el progreso de la unidad en curso queda sin calcular', () => {
    const unit = view(programHistory('PROGRESO')).units[3];

    expect(unit).toMatchObject({ available: false, cause: 'UNIDAD_EN_CURSO' });
    expect(unit.causeText).toBe(CAUSE_TEXT.UNIDAD_EN_CURSO);
  });

  it.each(Object.values(HISTORY_CAUSE))('la causa %s tiene un texto propio, no el código', (cause) => {
    const unit = view(single('CRAVING', closedUnit('CRAVING', 1, withoutData('CRAVING', cause)))).units[0];

    expect(unit.causeText).toBe(CAUSE_TEXT[cause]);
    expect(unit.causeText).not.toContain(cause);
  });

  it.each(['CAUSA_NUEVA', 'constructor', 'toString', '__proto__'])(
    'una causa no prevista (%s) usa un texto genérico y seguro',
    (cause) => {
      const unit = view(single('CRAVING', closedUnit('CRAVING', 1, withoutData('CRAVING', cause)))).units[0];

      expect(unit.causeText).toBe(UNKNOWN_CAUSE_TEXT);
      expect(unit.cause).toBe(cause);
    },
  );

  it('las fechas AAAA-MM-DD no se mueven de día por la zona horaria', () => {
    const unit = view(single('ADHERENCIA', closedUnit('ADHERENCIA', 1, {
      fecha_inicio_unidad: '2026-11-30',
      fecha_fin_unidad: '2026-12-06',
    }))).units[0];

    expect(unit.periodText).toMatch(/30/);
    expect(unit.periodText).toMatch(/6/);
    expect(unit.periodText).toMatch(/nov/);
    expect(unit.periodText).toMatch(/dic/);
    expect(unit.periodText).not.toMatch(/29|5 dic/);
  });

  it('un nombre vacío usa «Unidad N»', () => {
    const unit = view(single('ADHERENCIA', closedUnit('ADHERENCIA', 3, { nombre_unidad: '' }))).units[0];
    expect(unit.name).toBe('Unidad 3');
  });
});

describe('interpretHistory: indicadores', () => {
  it('consumo: promedio de vapeos y tendencia en texto', () => {
    const units = view(history('CONSUMO', [
      closedUnit('CONSUMO', 1),
      closedUnit('CONSUMO', 2, { valor: 1, tendencia: 'INCREMENTO' }),
      closedUnit('CONSUMO', 3, { ...withoutData('CONSUMO'), tendencia: 'NO_CALCULADA' }),
    ])).units;

    expect(units.map((unit) => unit.valueText)).toEqual(['12,5 vapeos', '1 vapeo', null]);
    expect(units.map((unit) => unit.details[0])).toEqual([
      'Tendencia: disminuyó',
      'Tendencia: aumentó',
      'Tendencia: sin calcular',
    ]);
  });

  it('un cero válido se muestra como valor, distinto de la falta de dato', () => {
    const data = history('ADHERENCIA', [
      closedUnit('ADHERENCIA', 1, { valor: 0 }),
      closedUnit('ADHERENCIA', 2, withoutData('ADHERENCIA')),
    ]);
    const { units, chart } = view(data);

    expect(units[0]).toMatchObject({ available: true, valueText: '0 %' });
    expect(units[1]).toMatchObject({ available: false, valueText: null });
    expect(chart.columns.map((column) => column.mark)).toEqual(['zero', 'none']);
  });

  it('craving en escala de 1 a 5', () => {
    const { units, chart } = view(programHistory('CRAVING'));

    expect(units[0].valueText).toBe('2,8 de 5');
    expect(chart.maxText).toBe('5 de 5');
    expect(chart.columns[0].heightPercent).toBeCloseTo(55);
  });

  it('progreso: puntaje de 0 a 100 y nivel almacenado', () => {
    const unit = view(single('PROGRESO', closedUnit('PROGRESO', 1))).units[0];

    expect(unit.valueText).toBe('68 de 100');
    expect(unit.details).toEqual(['Nivel: Avanzado']);
  });

  it('progreso sin participación: puntaje 0 explícito y sin nivel, nunca «Inicial»', () => {
    const unit = view(single('PROGRESO', closedUnit('PROGRESO', 1, {
      valor: 0,
      nivel: null,
      sin_participacion: true,
    }))).units[0];

    expect(unit.valueText).toBe('0 de 100');
    expect(unit.details[0]).toBe('Sin participación registrada en esta unidad');
    expect(unit.details.join(' ')).not.toContain('Inicial');
  });

  it('progreso con puntaje y sin nivel se muestra sin clasificar', () => {
    const unit = view(single('PROGRESO', closedUnit('PROGRESO', 1, { nivel: null }))).units[0];
    expect(unit.details).toEqual(['Nivel: sin clasificar']);
  });

  it('estado emocional: distribución con etiquetas y predominante, aunque `valor` sea null', () => {
    const { units, chart } = view(programHistory('ESTADO_EMOCIONAL'));

    expect(chart).toBeNull();
    expect(units[0]).toMatchObject({ available: true, value: null, valueText: null });
    expect(units[0].emotion.predominantLabels).toEqual(['Con ansiedad']);
    expect(units[0].emotion.tie).toBe(false);
    expect(units[0].emotion.distribution).toEqual([
      { label: 'Con ansiedad', percent: 60, percentText: '60 %', predominant: true },
      { label: 'Tranquilo', percent: 40, percentText: '40 %', predominant: false },
    ]);
  });

  it('estado emocional con empate: todos los predominantes', () => {
    const tie = closedUnit('ESTADO_EMOCIONAL', 1, {
      estados_predominantes: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' },
        { codigo: 'NEUTRO', etiqueta: 'Tranquilo' },
      ],
      distribucion: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad', porcentaje: 50 },
        { codigo: 'NEUTRO', etiqueta: 'Tranquilo', porcentaje: 50 },
      ],
    });
    const { emotion } = view(single('ESTADO_EMOCIONAL', tie)).units[0];

    expect(emotion.tie).toBe(true);
    expect(emotion.predominantLabels).toEqual(['Con ansiedad', 'Tranquilo']);
    expect(emotion.distribution.every((entry) => entry.predominant)).toBe(true);
  });

  it('los códigos emocionales no salen del servicio', () => {
    const serialized = JSON.stringify(view(programHistory('ESTADO_EMOCIONAL')));
    expect(serialized).not.toContain('ANSIOSO');
    expect(serialized).not.toContain('NEUTRO');
  });
});

describe('interpretHistory: gráfica y vacío', () => {
  it('`unidades: []` no es un error: vista vacía con el mensaje del backend y sin gráfica', () => {
    const result = view(emptyHistory('ADHERENCIA'));

    expect(result).toMatchObject({ isEmpty: true, emptyText: EMPTY_MESSAGE, chart: null });
  });

  it('sin mensaje del backend usa su equivalente de presentación', () => {
    expect(view(history('CONSUMO', [])).emptyText).toBe(EMPTY_MESSAGE);
  });

  it('sin ningún valor calculado no hay gráfica, pero sí unidades', () => {
    const data = history('CRAVING', [
      closedUnit('CRAVING', 1, withoutData('CRAVING', 'AUSENCIA_CRAVING_SIGNIFICATIVO')),
    ]);

    expect(view(data).chart).toBeNull();
    expect(view(data).units).toHaveLength(1);
  });

  it('escalas fijas para adherencia y progreso; consumo hasta su mayor promedio', () => {
    expect(view(programHistory('ADHERENCIA')).chart.maxText).toBe('100 %');
    expect(view(programHistory('PROGRESO')).chart.maxText).toBe('100 de 100');

    const consumption = view(history('CONSUMO', [
      closedUnit('CONSUMO', 1, { valor: 3.2 }),
      closedUnit('CONSUMO', 2, { valor: 1.6 }),
    ])).chart;
    expect(consumption.maxText).toBe('4');
    expect(consumption.columns.map((column) => column.heightPercent)).toEqual([80, 40]);
  });

  it('consumo con todos los promedios en cero usa una escala mínima de 1', () => {
    const chart = view(single('CONSUMO', closedUnit('CONSUMO', 1, { valor: 0 }))).chart;
    expect(chart.maxText).toBe('1');
    expect(chart.columns[0].mark).toBe('zero');
  });

  it('marca provisionales y definitivos en la gráfica', () => {
    const { columns } = view(programHistory('ADHERENCIA')).chart;
    expect(columns.map((column) => column.provisional)).toEqual([false, false, false, true]);
  });

  it('admite hasta 52 unidades', () => {
    const units = Array.from({ length: 52 }, (_, index) =>
      closedUnit('ADHERENCIA', index + 1, { id_unidad_temporal: `id-${index}` }),
    );
    expect(view(history('ADHERENCIA', units)).chart.columns).toHaveLength(52);
  });

  it('la vista no contiene texto de diario ni de chat', () => {
    const data = programHistory('ESTADO_EMOCIONAL');
    data.unidades[0].texto_entrada = 'Texto privado del diario';
    data.unidades[0].respuesta_chat = 'Respuesta privada del chat';

    const serialized = JSON.stringify(view(data));
    expect(serialized).not.toContain('privad');
  });
});

describe('classifyHistoryError (C-ERR-9)', () => {
  const http = (status, codigo, mensaje = 'Mensaje del backend.') =>
    classifyHistoryError(toApiError({ response: { status, data: { status, codigo, mensaje } } }));

  it.each(['INDICADOR_NO_VALIDO', 'PARAMETRO_INVALIDO'])('400 %s: mensaje del backend, sin reintento', (codigo) => {
    expect(http(400, codigo)).toEqual({
      status: L.BAD_REQUEST,
      message: 'Mensaje del backend.',
      canRetry: false,
    });
  });

  it('401 lleva a iniciar sesión', () => {
    expect(http(401, 'NO_AUTENTICADO').status).toBe(L.UNAUTHENTICATED);
  });

  it('403 no muestra el mensaje del backend', () => {
    const failure = http(403, 'ROL_NO_PERMITIDO');
    expect(failure.status).toBe(L.DENIED);
    expect(failure.message).not.toBe('Mensaje del backend.');
  });

  it('500 ERROR_CONSULTA_HISTORICO muestra su mensaje funcional', () => {
    const failure = http(500, 'ERROR_CONSULTA_HISTORICO', 'No fue posible consultar las métricas históricas del usuario.');
    expect(failure).toMatchObject({
      status: L.SERVER_ERROR,
      message: 'No fue posible consultar las métricas históricas del usuario.',
    });
  });

  it('sin conexión ofrece reintentar con el texto común', () => {
    const failure = classifyHistoryError(toApiError(new Error('Network Error')));

    expect(failure).toMatchObject({ status: L.CONNECTION_ERROR, canRetry: true });
    expect(toHistoryErrorDisplay(failure).codigo).toBe('SIN_CONEXION');
  });
});
