import { describe, expect, it } from 'vitest';

import { API_ERROR_CLIENTE, toApiError } from '@/shared/utils/apiError.js';

import {
  buildDays,
  frequencyResponse,
  noUnitResponse,
  PREVIOUS_UNIT_ID,
  trend,
  UNIT_ID,
} from '../test-utils/consumptionFrequencyFixtures.js';
import {
  FREQUENCY_LOAD_STATUS as L,
  NOTICE_TONE,
  REPORT_TYPE,
} from '../types/consumptionFrequency.js';

import {
  classifyFrequencyError,
  interpretFrequency,
  toErrorDisplay,
  unitOptionsFrom,
} from './consumptionFrequency.js';

const view = (overrides) => {
  const result = interpretFrequency(frequencyResponse(overrides));
  expect(result.ok).toBe(true);
  return result.view;
};

describe('días de la ventana (RF-57)', () => {
  it('conserva los 14 días del backend en su orden', () => {
    const { days } = view();

    expect(days).toHaveLength(14);
    expect(days.map((day) => day.date)).toEqual(buildDays().map((day) => day.fecha));
    expect(days[0].axisLabel).toBe('4');
    expect(days[13].axisLabel).toBe('17');
  });

  it('un día positivo lleva su valor, su texto y una barra proporcional', () => {
    const { days } = view();

    expect(days[0]).toMatchObject({ type: REPORT_TYPE.POSITIVE, value: 3, text: '3 vapeos' });
    expect(days[3]).toMatchObject({ value: 5, heightPercent: 100 });
    expect(days[0].heightPercent).toBe(60);
    expect(days[4].text).toBe('1 vapeo');
  });

  it('un cero explícito es cero, sin barra, y se nombra como reporte de cero', () => {
    const day = view().days[1];

    expect(day).toMatchObject({ type: REPORT_TYPE.ZERO, value: 0, heightPercent: 0 });
    expect(day.text).toBe('Reportaste cero vapeos');
  });

  it('un día NO_REPORTADO conserva null y nunca se presenta como 0', () => {
    const day = view().days[2];

    expect(day).toMatchObject({ type: REPORT_TYPE.NOT_REPORTED, value: null, heightPercent: 0 });
    expect(day.text).toBe('Sin reporte');
    expect(day.text).not.toMatch(/0/);
  });

  it('una ventana sin reportes no produce barras ni divide por cero', () => {
    const { days } = view({ frecuencias_diarias: buildDays(Array(14).fill(null)) });

    expect(days.every((day) => day.heightPercent === 0 && day.value === null)).toBe(true);
  });

  it('las etiquetas no se corren de día por la zona horaria del dispositivo', () => {
    expect(view().days[0].longLabel).toMatch(/4 de diciembre/);
  });
});

describe('resumen de la unidad (RF-57)', () => {
  it('muestra el promedio calculado por el backend', () => {
    expect(view().unit).toMatchObject({
      id: UNIT_ID,
      name: 'Semana 2',
      averageText: '1,5',
      hasAverage: true,
      daysReported: 10,
      daysWithoutReport: 4,
      stateText: 'Promedio calculado',
    });
  });

  it('promedio null sin días reportados: «Sin datos suficientes», nunca 0', () => {
    const { unit } = view({
      frecuencia_unidad: {
        id_unidad_temporal: UNIT_ID,
        nombre_unidad: 'Semana 1',
        promedio: null,
        dias_reportados: 0,
        dias_sin_reporte: 5,
        estado: 'NO_CALCULADA',
      },
    });

    expect(unit).toMatchObject({
      averageText: 'Sin datos suficientes',
      hasAverage: false,
      stateText: 'Promedio no calculado',
    });
  });

  it('promedio null con días reportados: «No calculado»', () => {
    const { unit } = view({
      frecuencia_unidad: {
        id_unidad_temporal: UNIT_ID,
        nombre_unidad: '',
        promedio: null,
        dias_reportados: 2,
        dias_sin_reporte: 1,
        estado: 'NO_CALCULADA',
      },
    });

    expect(unit.averageText).toBe('No calculado');
    expect(unit.name).toBe('Unidad del programa');
  });

  it('sin unidad disponible la unidad es null', () => {
    expect(view({ frecuencia_unidad: null }).unit).toBeNull();
  });

  it('el historial se ordena por unidad y no inventa unidades', () => {
    const { history } = view({
      historial_unidades: [
        { id_unidad_temporal: 'b', orden_unidad: 3, promedio: 2, estado: 'CALCULADA' },
        { id_unidad_temporal: 'a', orden_unidad: 1, promedio: 4.25, estado: 'CALCULADA' },
      ],
    });

    expect(history.map((entry) => [entry.label, entry.averageText])).toEqual([
      ['Unidad 1', '4,25'],
      ['Unidad 3', '2'],
    ]);
  });
});

describe('tendencia (RF-58)', () => {
  it('reducción con porcentaje y referencia a la unidad anterior', () => {
    expect(view().trend).toMatchObject({
      title: 'Tu consumo disminuyó',
      percentText: '-64,3 %',
      referenceText: 'Comparado con la unidad anterior',
      causeText: null,
      supportText: null,
    });
  });

  it('estable', () => {
    expect(view({ tendencia: trend('ESTABLE', 2.5) }).trend).toMatchObject({
      title: 'Tu consumo se mantiene',
      percentText: '+2,5 %',
    });
  });

  it('incremento con un mensaje de apoyo que no culpa', () => {
    const t = view({ tendencia: trend('INCREMENTO', 40) }).trend;

    expect(t).toMatchObject({ title: 'Tu consumo aumentó', percentText: '+40 %' });
    expect(t.supportText).toMatch(/parte del proceso/);
    expect(t.supportText).not.toMatch(/culpa|fall|mal/i);
  });

  it('incremento desde una referencia en cero: sin porcentaje inventado', () => {
    const t = view({ tendencia: trend('INCREMENTO', null) }).trend;

    expect(t.percentText).toBeNull();
    expect(t.noPercentText).toBe('Sin variación porcentual para esta comparación.');
  });

  it('primera unidad comparada con la línea base', () => {
    expect(view({ tendencia: trend('REDUCCION', -20, 'LINEA_BASE') }).trend.referenceText).toBe(
      'Comparado con tu línea base',
    );
  });

  it('no calculada por datos insuficientes', () => {
    const t = view({
      tendencia: trend('NO_CALCULADA', null, 'UNIDAD_ANTERIOR', 'DATOS_INSUFICIENTES'),
    }).trend;

    expect(t).toMatchObject({
      title: 'Tendencia aún no disponible',
      percentText: null,
      noPercentText: null,
    });
    expect(t.causeText).toMatch(/reportes suficientes/);
  });

  it('no calculada sin periodo de referencia', () => {
    const t = view({
      tendencia: trend('NO_CALCULADA', null, 'LINEA_BASE', 'PERIODO_SIN_REFERENCIA'),
    }).trend;

    expect(t.causeText).toMatch(/periodo de referencia/);
  });

  it('sin unidad: sin referencia ni porcentaje', () => {
    const t = view({
      frecuencia_unidad: null,
      tendencia: trend('NO_CALCULADA', null, null, 'DATOS_INSUFICIENTES'),
    }).trend;

    expect(t.referenceText).toBeNull();
    expect(t.percentText).toBeNull();
  });
});

describe('estado del cálculo', () => {
  it.each([
    ['PROVISIONAL', 'Valor provisional'],
    ['DEFINITIVO', 'Valor definitivo'],
  ])('tipo de valor %s', (tipo, label) => {
    expect(view({ tipo_valor: tipo }).valueType).toMatchObject({ value: tipo, label });
  });

  it('con unidad, provisional y definitivo conservan su texto', () => {
    expect(view({ tipo_valor: 'PROVISIONAL' }).valueType.detail).toMatch(/sigue en curso/);
    expect(view({ tipo_valor: 'DEFINITIVO' }).valueType.detail).toMatch(/ya terminó/);
  });

  it('sin unidad no hay tipo de valor y se avisa que no hay unidad disponible', () => {
    const result = view({ frecuencia_unidad: null });

    expect(result.valueType).toBeNull();
    expect(result.notices[0]).toMatchObject({
      id: 'SIN_UNIDAD',
      tone: NOTICE_TONE.INFO,
      title: 'Todavía no hay una unidad disponible',
    });
    expect(result.notices[0].text).not.toMatch(/en curso/);
  });

  it('respuesta real sin unidad ni cálculo (integración del 2026-12-17)', () => {
    const result = interpretFrequency(noUnitResponse());

    expect(result.ok).toBe(true);
    const { view: real } = result;
    expect(real.unit).toBeNull();
    expect(real.valueType).toBeNull();
    expect(real.lastCalculationText).toBeNull();
    expect(real.history).toEqual([]);
    expect(real.notices.map((notice) => notice.id)).toEqual(['SIN_UNIDAD', 'DESACTUALIZADO']);
    expect(real.notices[1]).toMatchObject({
      tone: NOTICE_TONE.INFO,
      title: 'Aún no hay resultados calculados',
    });
    expect(real.trend).toMatchObject({ referenceText: null, percentText: null });
    expect(real.days).toHaveLength(14);
    expect(real.days.every((day) => day.value === null && day.text === 'Sin reporte')).toBe(true);
    expect(unitOptionsFrom(real)).toEqual([]);
  });

  it('ACTUALIZADO con cálculo no muestra avisos', () => {
    expect(view().notices).toEqual([]);
  });

  it.each([
    ['CALCULANDO', NOTICE_TONE.INFO, 'Estamos calculando tus resultados'],
    ['DESACTUALIZADO', NOTICE_TONE.WARNING, 'Tus resultados pueden no estar al día'],
    ['ERROR_CALCULO', NOTICE_TONE.DANGER, 'No pudimos actualizar tus resultados'],
  ])('%s con cálculo previo avisa que puede no incluir los reportes más recientes', (estado, tone, title) => {
    const [notice] = view({ estado_indicador: estado }).notices;

    expect(notice).toMatchObject({ id: estado, tone, title });
    expect(notice.text).toMatch(/último cálculo registrado/);
    expect(notice.text).toMatch(/reportes más recientes/);
  });

  it.each([
    ['CALCULANDO', NOTICE_TONE.INFO, 'Estamos calculando tus resultados'],
    ['DESACTUALIZADO', NOTICE_TONE.INFO, 'Aún no hay resultados calculados'],
    ['ERROR_CALCULO', NOTICE_TONE.DANGER, 'No pudimos calcular tus resultados'],
    ['ACTUALIZADO', NOTICE_TONE.INFO, 'Aún no hay resultados calculados'],
  ])('%s sin cálculo registrado no habla de últimos resultados', (estado, tone, title) => {
    const [notice] = view({ estado_indicador: estado, fecha_ultimo_calculo: null }).notices;

    expect(notice).toMatchObject({ id: estado, tone, title });
    expect(notice.text).toMatch(/Todavía no hay un cálculo registrado/);
    expect(notice.text).not.toMatch(/último cálculo|últimos resultados/i);
  });

  it('solo CALCULANDO afirma que hay un cálculo en curso', () => {
    for (const estado of ['DESACTUALIZADO', 'ERROR_CALCULO', 'ACTUALIZADO']) {
      for (const fecha of [null, '2026-12-17T20:10:02.000Z']) {
        const text = view({ estado_indicador: estado, fecha_ultimo_calculo: fecha })
          .notices.map((notice) => `${notice.title} ${notice.text}`)
          .join(' ');

        expect(text).not.toMatch(/calculando|procesamiento pendiente|se actualizarán/i);
      }
    }
  });

  it('una fecha de cálculo ilegible cuenta como ausencia de cálculo', () => {
    const { lastCalculationText, notices } = view({
      estado_indicador: 'DESACTUALIZADO',
      fecha_ultimo_calculo: 'no-es-fecha',
    });

    expect(lastCalculationText).toBeNull();
    expect(notices[0].title).toBe('Aún no hay resultados calculados');
  });

  it('REGISTROS_EXCLUIDOS_POR_RANGO muestra el aviso; un código desconocido se ignora', () => {
    const { notices } = view({
      advertencias: ['REGISTROS_EXCLUIDOS_POR_RANGO', 'OTRA_COSA', 'REGISTROS_EXCLUIDOS_POR_RANGO'],
    });

    expect(notices).toHaveLength(1);
    expect(notices[0].text).toBe(
      'Se excluyeron algunos registros porque sus valores estaban fuera del rango permitido.',
    );
  });

  it('la fecha del último cálculo se muestra en hora de Colombia', () => {
    // 20:10 UTC son las 15:10 en Bogotá (UTC-5).
    expect(view().lastCalculationText).toMatch(/17 de diciembre de 2026/);
    expect(view().lastCalculationText).toMatch(/3:10/);
  });

  it('sin fecha de último cálculo queda null', () => {
    expect(view({ fecha_ultimo_calculo: null }).lastCalculationText).toBeNull();
  });
});

describe('respuestas inválidas: se rechazan completas', () => {
  const days = buildDays();

  it.each([
    ['no es un objeto', null],
    ['arreglo', []],
    ['13 días', frequencyResponse({ frecuencias_diarias: days.slice(1) })],
    ['15 días', frequencyResponse({ frecuencias_diarias: [...days, days[0]] })],
    ['días desordenados', frequencyResponse({ frecuencias_diarias: [days[1], days[0], ...days.slice(2)] })],
    ['fecha inexistente', frequencyResponse({ frecuencias_diarias: [{ ...days[0], fecha: '2026-02-30' }, ...days.slice(1)] })],
    ['NO_REPORTADO con valor 0', frequencyResponse({ frecuencias_diarias: [{ ...days[2], valor: 0 }, ...days.slice(1)] })],
    ['positivo con valor 0', frequencyResponse({ frecuencias_diarias: [{ ...days[0], valor: 0 }, ...days.slice(1)] })],
    ['cero con valor null', frequencyResponse({ frecuencias_diarias: [{ ...days[1], valor: null }, ...days.slice(1)] })],
    ['tipo de reporte desconocido', frequencyResponse({ frecuencias_diarias: [{ ...days[0], tipo_reporte: 'OTRO' }, ...days.slice(1)] })],
    ['promedio como texto', frequencyResponse({ frecuencia_unidad: { ...frequencyResponse().frecuencia_unidad, promedio: '1.5' } })],
    ['estado de unidad desconocido', frequencyResponse({ frecuencia_unidad: { ...frequencyResponse().frecuencia_unidad, estado: 'X' } })],
    ['tendencia desconocida', frequencyResponse({ tendencia: trend('BAJA', null) })],
    ['variación no numérica', frequencyResponse({ tendencia: trend('REDUCCION', '-10') })],
    ['estado de indicador desconocido', frequencyResponse({ estado_indicador: 'LISTO' })],
    ['tipo de valor ausente', frequencyResponse({ tipo_valor: undefined })],
    ['historial no es arreglo', frequencyResponse({ historial_unidades: null })],
    ['advertencias no es arreglo', frequencyResponse({ advertencias: 'X' })],
    ['total negativo', frequencyResponse({ total_dias_reportados: -1 })],
  ])('%s', (_, data) => {
    expect(interpretFrequency(data)).toEqual({ ok: false });
  });
});

describe('opciones de unidad', () => {
  it('la unidad actual (sin filtro) y solo las unidades anteriores entregadas', () => {
    expect(unitOptionsFrom(view())).toEqual([
      { id: null, label: 'Semana 2 (actual)' },
      { id: PREVIOUS_UNIT_ID, label: 'Unidad 1' },
    ]);
  });

  it('sin unidad no hay selector', () => {
    expect(unitOptionsFrom(view({ frecuencia_unidad: null }))).toEqual([]);
  });
});

describe('errores', () => {
  const http = (status, codigo, mensaje = 'Del backend.') =>
    toApiError({ response: { status, data: { status, codigo, mensaje } } });

  it('401 lleva al inicio de sesión', () => {
    expect(classifyFrequencyError(http(401, 'NO_AUTENTICADO')).status).toBe(L.UNAUTHENTICATED);
  });

  it('403 deniega sin mostrar el mensaje del backend', () => {
    const failure = classifyFrequencyError(http(403, 'ROL_NO_PERMITIDO', 'detalle interno'));

    expect(failure).toMatchObject({ status: L.DENIED, canRetry: false });
    expect(failure.message).not.toContain('detalle interno');
  });

  it('404 UNIDAD_TEMPORAL_NO_ENCONTRADA ofrece volver a la unidad actual', () => {
    expect(classifyFrequencyError(http(404, 'UNIDAD_TEMPORAL_NO_ENCONTRADA'))).toMatchObject({
      status: L.UNIT_NOT_FOUND,
      canRetry: false,
    });
  });

  it('un 404 con otro código es un error genérico', () => {
    expect(classifyFrequencyError(http(404, 'OTRO')).status).toBe(L.SERVER_ERROR);
  });

  it('un 500 muestra el mensaje del backend y permite reintentar', () => {
    expect(classifyFrequencyError(http(500, 'ERROR_INTERNO', 'Falló.'))).toMatchObject({
      status: L.SERVER_ERROR,
      message: 'Falló.',
      canRetry: true,
    });
  });

  it('sin conexión permite reintentar con el texto común', () => {
    const failure = classifyFrequencyError(toApiError(new Error('Network Error')));

    expect(failure).toMatchObject({ status: L.CONNECTION_ERROR, canRetry: true });
    expect(toErrorDisplay(failure).codigo).toBe(API_ERROR_CLIENTE.SIN_CONEXION);
  });
});
