import { describe, expect, it } from 'vitest';

import { API_ERROR_CLIENTE, toApiError } from '@/shared/utils/apiError.js';

import {
  allInState,
  emptySummary,
  fullSummary,
  withIndicator,
} from '../test-utils/progressSummaryFixtures.js';
import { SUMMARY_LOAD_STATUS as L } from '../types/progressSummary.js';

import {
  classifySummaryError,
  interpretSummary,
  invalidSummaryResponse,
  isValidSummaryResponse,
  toSummaryErrorDisplay,
} from './progressSummary.js';

const view = (data) => {
  const result = interpretSummary(data);
  expect(result.ok).toBe(true);
  return result.view;
};
const indicator = (data, id) =>
  id === 'retroalimentacion'
    ? view(data).feedback
    : view(data).indicators.find((item) => item.id === id);

describe('isValidSummaryResponse (contrato RF-73)', () => {
  it('acepta el contrato completo y la lectura vacía del backend', () => {
    expect(isValidSummaryResponse(fullSummary())).toBe(true);
    expect(isValidSummaryResponse(emptySummary())).toBe(true);
  });

  it.each([
    ['nulo', null],
    ['arreglo', []],
    ['sin racha', { ...fullSummary(), racha: undefined }],
    ['unidad sin nombre', fullSummary({ unidad_actual: { id_unidad_temporal: 'u', nombre_unidad: '', orden_unidad: 1 } })],
    ['orden de unidad 0', fullSummary({ unidad_actual: { id_unidad_temporal: 'u', nombre_unidad: 'S', orden_unidad: 0 } })],
    ['estado de indicador desconocido', withIndicator('racha', { estado_indicador: 'LISTO' })],
    ['sin estado_indicador', withIndicator('adherencia', { estado_indicador: undefined })],
    ['fecha de cálculo inválida', withIndicator('adherencia', { fecha_ultimo_calculo: 'ayer' })],
    ['sin fecha_ultimo_calculo', withIndicator('adherencia', { fecha_ultimo_calculo: undefined })],
    ['disponible no booleano', withIndicator('adherencia', { disponible: 'si' })],
    ['racha negativa', withIndicator('racha', { valor: -1 })],
    ['máximo menor que la racha', withIndicator('racha', { maximo_historico: 2 })],
    ['racha sin cálculo pero disponible', withIndicator('racha', { fecha_ultimo_calculo: null })],
    ['SIN_RACHA con días', withIndicator('racha', { estado_racha: 'SIN_RACHA' })],
    ['estado de racha desconocido', withIndicator('racha', { estado_racha: 'ROTA' })],
    ['tendencia desconocida', withIndicator('tendencia_consumo', { valor: 'BAJA' })],
    ['NO_CALCULADA disponible', withIndicator('tendencia_consumo', { valor: 'NO_CALCULADA' })],
    ['tendencia disponible sin tipo', withIndicator('tendencia_consumo', { tipo_valor: null })],
    ['tipo de valor desconocido', withIndicator('tendencia_consumo', { tipo_valor: 'FINAL' })],
    ['adherencia mayor a 100', withIndicator('adherencia', { valor: 120 })],
    ['adherencia como texto', withIndicator('adherencia', { valor: '71.9' })],
    ['adherencia nula disponible', withIndicator('adherencia', { valor: null })],
    ['emoción sin etiqueta', withIndicator('estado_emocional_predominante', { valor: [{ codigo: 'ANSIOSO' }] })],
    ['emoción repetida', withIndicator('estado_emocional_predominante', { valor: [{ codigo: 'A', etiqueta: 'a' }, { codigo: 'A', etiqueta: 'b' }] })],
    ['emoción vacía disponible', withIndicator('estado_emocional_predominante', { valor: [] })],
    ['nivel desconocido', withIndicator('ultimo_progreso', { nivel: 'EXPERTO' })],
    ['puntaje fuera de rango', withIndicator('ultimo_progreso', { puntaje: 101 })],
    ['sin participación con nivel', withIndicator('ultimo_progreso', { sin_participacion: true })],
    ['sin cierre con puntaje', withIndicator('ultimo_progreso', { disponible: false })],
    ['retroalimentación sin mensaje', withIndicator('retroalimentacion', { mensaje: '' })],
    ['retroalimentación sin provisional', withIndicator('retroalimentacion', { provisional: null })],
    ['mensaje sin disponibilidad', withIndicator('retroalimentacion', { disponible: false })],
  ])('rechaza la respuesta completa: %s', (_, data) => {
    expect(isValidSummaryResponse(data)).toBe(false);
    expect(interpretSummary(data)).toEqual({ ok: false });
  });
});

describe('interpretSummary: racha', () => {
  it('disponible: días actuales, máximo histórico y estado', () => {
    const streak = indicator(fullSummary(), 'racha');

    expect(streak).toMatchObject({ available: true, valueText: '5 días', badge: 'Racha activa' });
    expect(streak.details).toContain('Máximo histórico: 9 días');
  });

  it('racha 0 calculada: «0 días», sin confundirse con «sin calcular»', () => {
    const data = withIndicator('racha', { valor: 0, estado_racha: 'SIN_RACHA' });
    const streak = indicator(data, 'racha');

    expect(streak.valueText).toBe('0 días');
    expect(streak.badge).toBe('Sin racha activa');
    expect(streak.emptyText).toBeNull();
  });

  it('racha no calculada: sin cifras ni ceros', () => {
    const streak = indicator(emptySummary(), 'racha');

    expect(streak.available).toBe(false);
    expect(streak.valueText).toBeNull();
    expect(streak.emptyText).toContain('Todavía no hay una racha calculada');
  });
});

describe('interpretSummary: tendencia', () => {
  it.each([
    ['REDUCCION', 'Tu consumo disminuyó'],
    ['ESTABLE', 'Tu consumo se mantiene'],
    ['INCREMENTO', 'Tu consumo aumentó'],
  ])('%s → «%s»', (valor, text) => {
    const trend = indicator(withIndicator('tendencia_consumo', { valor }), 'tendencia_consumo');
    expect(trend.valueText).toBe(text);
  });

  it('un incremento se acompaña sin juzgar', () => {
    const trend = indicator(withIndicator('tendencia_consumo', { valor: 'INCREMENTO' }), 'tendencia_consumo');
    expect(trend.details.join(' ')).toContain('Los cambios son parte del proceso');
  });

  it('NO_CALCULADA: «Aún sin calcular», sin tipo de valor', () => {
    const trend = indicator(emptySummary(), 'tendencia_consumo');
    expect(trend).toMatchObject({ available: false, valueText: 'Aún sin calcular', valueType: null });
  });

  it.each([
    ['PROVISIONAL', 'Provisional'],
    ['DEFINITIVO', 'Definitivo'],
  ])('tipo %s se identifica como «%s»', (tipo_valor, label) => {
    const trend = indicator(withIndicator('tendencia_consumo', { tipo_valor }), 'tendencia_consumo');
    expect(trend.valueType.label).toBe(label);
  });
});

describe('interpretSummary: adherencia', () => {
  it('porcentaje con coma decimal', () =>
    expect(indicator(fullSummary(), 'adherencia').valueText).toBe('71,9 %'));

  it('0 disponible se muestra «0 %», no como «sin datos»', () => {
    const adherence = indicator(withIndicator('adherencia', { valor: 0 }), 'adherencia');
    expect(adherence).toMatchObject({ available: true, valueText: '0 %', emptyText: null });
  });

  it('no disponible: «Todavía no hay datos disponibles», sin convertir a 0', () => {
    const adherence = indicator(emptySummary(), 'adherencia');
    expect(adherence.valueText).toBeNull();
    expect(adherence.emptyText).toBe('Todavía no hay datos disponibles.');
  });

  it('tipo definitivo', () => {
    const adherence = indicator(withIndicator('adherencia', { tipo_valor: 'DEFINITIVO' }), 'adherencia');
    expect(adherence.valueType.label).toBe('Definitivo');
  });
});

describe('interpretSummary: estado emocional', () => {
  it('usa la etiqueta del backend, nunca el código', () => {
    const emotion = indicator(fullSummary(), 'estado_emocional_predominante');
    expect(emotion.chips).toEqual(['Con ansiedad']);
    expect(JSON.stringify(emotion)).not.toContain('ANSIOSO');
  });

  it('con empate muestra todas las etiquetas, en el orden recibido', () => {
    const data = withIndicator('estado_emocional_predominante', {
      valor: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' },
        { codigo: 'TRISTE', etiqueta: 'Con tristeza' },
      ],
    });
    const emotion = indicator(data, 'estado_emocional_predominante');

    expect(emotion.chips).toEqual(['Con ansiedad', 'Con tristeza']);
    expect(emotion.details).toEqual(['Estos estados aparecieron con la misma frecuencia.']);
  });

  it('sin datos emocionales: no disponible', () =>
    expect(indicator(emptySummary(), 'estado_emocional_predominante')).toMatchObject({
      available: false,
      chips: [],
      emptyText: 'Todavía no hay datos disponibles.',
    }));
});

describe('interpretSummary: último progreso', () => {
  it.each([
    ['INICIAL', 'Inicial'],
    ['EN_AVANCE', 'En avance'],
    ['AVANZADO', 'Avanzado'],
    ['CONSOLIDADO', 'Consolidado'],
    ['NO_CLASIFICABLE', 'Sin clasificar'],
  ])('nivel %s → «%s», con el puntaje del backend', (nivel, text) => {
    const progress = indicator(withIndicator('ultimo_progreso', { nivel }), 'ultimo_progreso');

    expect(progress.valueText).toBe(text);
    expect(progress.details).toContain('Puntaje: 68 de 100');
    expect(progress.details).toContain('De tu última unidad cerrada.');
  });

  it('NO_CLASIFICABLE se explica con un texto comprensible', () => {
    const progress = indicator(withIndicator('ultimo_progreso', { nivel: 'NO_CLASIFICABLE', puntaje: null }), 'ultimo_progreso');
    expect(progress.details).toContain('Puntaje aún no disponible');
    expect(progress.details).toContain('No hubo información suficiente para clasificar esa unidad.');
  });

  it('sin participación: lo dice y no la clasifica como «Inicial»', () => {
    const data = withIndicator('ultimo_progreso', { puntaje: 0, nivel: null, sin_participacion: true });
    const progress = indicator(data, 'ultimo_progreso');

    expect(progress.valueText).toBe('Sin participación registrada');
    expect(JSON.stringify(progress)).not.toContain('Inicial');
    expect(progress.details.join(' ')).toContain('sin participación registrada');
    expect(progress.details.join(' ')).not.toContain('Puntaje');
  });

  it('un cierre sin nivel todavía no inventa uno', () => {
    const progress = indicator(withIndicator('ultimo_progreso', { nivel: null }), 'ultimo_progreso');
    expect(progress.valueText).toBe('Nivel aún no disponible');
  });

  it('sin cierre: no hay puntaje ni nivel', () => {
    const progress = indicator(emptySummary(), 'ultimo_progreso');
    expect(progress).toMatchObject({ available: false, valueText: null, emptyText: 'Todavía no se ha cerrado ninguna unidad.' });
  });

  it('un puntaje decimal se formatea sin recalcularse', () => {
    const progress = indicator(withIndicator('ultimo_progreso', { puntaje: 67.45 }), 'ultimo_progreso');
    expect(progress.details).toContain('Puntaje: 67,5 de 100');
  });
});

describe('interpretSummary: retroalimentación', () => {
  it('mensaje tal cual y aviso de plantilla provisional', () => {
    const feedback = view(fullSummary()).feedback;

    expect(feedback.valueText).toBe('Vas por buen camino');
    expect(feedback.details).toEqual([
      'Este mensaje usa una plantilla provisional y puede cambiar cuando se revise.',
    ]);
  });

  it('plantilla definitiva: sin aviso', () =>
    expect(view(withIndicator('retroalimentacion', { provisional: false })).feedback.details).toEqual([]));

  it('sin cierre: no disponible', () =>
    expect(view(emptySummary()).feedback).toMatchObject({
      available: false,
      emptyText: 'Todavía no hay retroalimentación de una unidad cerrada.',
    }));
});

describe('interpretSummary: unidad, fechas y avisos', () => {
  it('nombra la unidad actual y, sin ella, no inventa ninguna', () => {
    expect(view(fullSummary()).unitText).toBe('Unidad actual: Semana 2');
    expect(view(fullSummary({ unidad_actual: null })).unitText).toBeNull();
  });

  it('la fecha del último cálculo va en hora de Colombia', () => {
    // 05:15 UTC es 00:15 en Colombia (UTC-5) del mismo día.
    const text = indicator(fullSummary(), 'racha').lastCalculationText;
    expect(text).toContain('6 de diciembre de 2026');
    expect(text).toMatch(/12:15/);
  });

  it('sin fecha de cálculo no se inventa una', () => {
    const data = withIndicator('adherencia', { fecha_ultimo_calculo: null });
    expect(indicator(data, 'adherencia').lastCalculationText).toBeNull();
  });

  it('el modelo de presentación no lleva identificadores técnicos', () => {
    const text = JSON.stringify(view(fullSummary()));
    expect(text).not.toContain('unidad-actual-u2');
    expect(text).not.toContain('unidad-cerrada-u1');
    expect(text).not.toContain('version_plantilla');
  });

  it.each([
    ['DESACTUALIZADO', 'WARNING', 'Algunos datos pueden no estar al día'],
    ['CALCULANDO', 'INFO', 'Estamos calculando algunos de tus datos'],
    ['ERROR_CALCULO', 'DANGER', 'No pudimos actualizar algunos de tus datos'],
  ])('%s genera su propio aviso con los indicadores afectados', (estado, tone, title) => {
    const notices = view(allInState(estado)).notices;

    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatchObject({ id: estado, tone, title });
    expect(notices[0].text).toContain('Racha sin vapear');
    expect(notices[0].text).toContain('Retroalimentación');
  });

  it('un error de cálculo no se presenta como una actualización en curso', () => {
    const [notice] = view(allInState('ERROR_CALCULO')).notices;
    expect(notice.text).not.toMatch(/calculando|cuando termine/i);
  });

  it('separa los estados distintos y nombra solo los afectados', () => {
    const data = withIndicator('racha', { estado_indicador: 'ERROR_CALCULO' });
    const notices = view(data).notices;

    expect(notices.map(({ id }) => id)).toEqual(['ERROR_CALCULO', 'DESACTUALIZADO']);
    expect(notices[0].text.startsWith('Racha sin vapear:')).toBe(true);
    expect(notices[1].text.startsWith('Adherencia:')).toBe(true);
  });

  it('todo ACTUALIZADO: sin avisos ni marcas', () => {
    const result = view(allInState('ACTUALIZADO'));
    expect(result.notices).toEqual([]);
    expect(result.indicators.every((item) => item.stateBadge === null)).toBe(true);
  });

  it('sin datos: estado vacío, sin avisos ni marcas de alarma', () => {
    const result = view(emptySummary());

    expect(result.isEmpty).toBe(true);
    expect(result.notices).toEqual([]);
    expect([...result.indicators, result.feedback].every((item) => item.stateBadge === null)).toBe(true);
  });

  it('un indicador sin datos que se está calculando lo dice en su tarjeta, sin aviso general', () => {
    const data = withIndicator('adherencia', { disponible: false, valor: null, tipo_valor: null, estado_indicador: 'CALCULANDO' });
    const result = view(data);

    expect(indicator(data, 'adherencia').stateBadge).toBe('Calculando');
    expect(result.notices).toEqual([]);
  });

  it('el modelo es inmutable', () => {
    const result = view(fullSummary());
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.indicators[0].details)).toBe(true);
  });
});

describe('errores del resumen', () => {
  const http = (status, codigo, mensaje = 'Del backend.') =>
    classifySummaryError(toApiError({ response: { status, data: { status, codigo, mensaje } } }));

  it('401 lleva al inicio de sesión, sin mensaje', () =>
    expect(http(401, 'NO_AUTENTICADO')).toEqual({ status: L.UNAUTHENTICATED, message: '', canRetry: false }));

  it('403 muestra un texto propio, sin reintento', () =>
    expect(http(403, 'ROL_NO_PERMITIDO')).toEqual({
      status: L.DENIED,
      message: 'No tienes acceso a esta consulta con tu sesión actual.',
      canRetry: false,
    }));

  it('sin conexión: reintento con el texto común', () => {
    const failure = classifySummaryError(toApiError(new Error('Network Error')));
    expect(failure).toMatchObject({ status: L.CONNECTION_ERROR, canRetry: true });
    expect(toSummaryErrorDisplay(failure).codigo).toBe(API_ERROR_CLIENTE.SIN_CONEXION);
  });

  it('un 5xx muestra el mensaje del backend tal cual', () =>
    expect(http(500, 'ERROR_INTERNO')).toMatchObject({ status: L.SERVER_ERROR, message: 'Del backend.' }));

  it('respuesta inválida: texto propio y reintento', () =>
    expect(invalidSummaryResponse()).toEqual({
      status: L.INVALID_RESPONSE,
      message: 'Recibimos una respuesta de tu progreso que no pudimos interpretar.',
      canRetry: true,
    }));
});
