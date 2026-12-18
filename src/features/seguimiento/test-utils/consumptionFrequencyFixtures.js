/*
 * Datos SINTÉTICOS para pruebas de RF-57 y RF-58 (C-ORG-6). No se importan
 * desde código de producción. Los UUID son inventados y no existen en
 * ninguna base.
 */

export const UNIT_ID = '11111111-1111-4111-8111-111111111111';
export const PREVIOUS_UNIT_ID = '22222222-2222-4222-8222-222222222222';
export const FIRST_UNIT_ID = '33333333-3333-4333-8333-333333333333';

const FIRST_DAY = Date.UTC(2026, 11, 4);
const isoDay = (offset) => new Date(FIRST_DAY + offset * 86_400_000).toISOString().slice(0, 10);

const sessionId = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;

/*
 * Ventana de 14 días: un número > 0 es consumo positivo, 0 es cero
 * explícito y null es un día sin reporte.
 */
export function buildDays(values = [3, 0, null, 5, 1, null, null, 2, 0, 4, null, 1, 0, 2]) {
  return values.map((value, i) => {
    if (value === null) {
      return { fecha: isoDay(i), valor: null, tipo_reporte: 'NO_REPORTADO', id_sesion: null };
    }
    return {
      fecha: isoDay(i),
      valor: value,
      tipo_reporte: value === 0 ? 'EXPLICITO_CERO' : 'EXPLICITO_POSITIVO',
      id_sesion: sessionId(i + 1),
    };
  });
}

export function frequencyResponse(overrides = {}) {
  return {
    frecuencias_diarias: buildDays(),
    frecuencia_unidad: {
      id_unidad_temporal: UNIT_ID,
      nombre_unidad: 'Semana 2',
      promedio: 1.5,
      dias_reportados: 10,
      dias_sin_reporte: 4,
      estado: 'CALCULADA',
    },
    historial_unidades: [
      {
        id_unidad_temporal: PREVIOUS_UNIT_ID,
        orden_unidad: 1,
        promedio: 4.2,
        estado: 'CALCULADA',
      },
    ],
    total_dias_reportados: 17,
    tendencia: {
      valor: 'REDUCCION',
      variacion_porcentual: -64.3,
      origen_referencia: 'UNIDAD_ANTERIOR',
      causa: null,
    },
    advertencias: [],
    estado_indicador: 'ACTUALIZADO',
    tipo_valor: 'PROVISIONAL',
    fecha_ultimo_calculo: '2026-12-17T20:10:02.000Z',
    ...overrides,
  };
}

export const trend = (valor, variacion, origen = 'UNIDAD_ANTERIOR', causa = null) => ({
  valor,
  variacion_porcentual: variacion,
  origen_referencia: origen,
  causa,
});

/*
 * Forma de la primera respuesta real (integración del 2026-12-17), con
 * valores sintéticos: sin unidad, sin historial, sin cálculo registrado y
 * 14 días sin reporte.
 */
export function noUnitResponse(overrides = {}) {
  return frequencyResponse({
    frecuencias_diarias: buildDays(Array(14).fill(null)),
    frecuencia_unidad: null,
    historial_unidades: [],
    total_dias_reportados: 0,
    tendencia: trend('NO_CALCULADA', null, null, 'DATOS_INSUFICIENTES'),
    advertencias: [],
    estado_indicador: 'DESACTUALIZADO',
    tipo_valor: 'PROVISIONAL',
    fecha_ultimo_calculo: null,
    ...overrides,
  });
}
