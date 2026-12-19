/*
 * RF-73 y RF-81: respuestas sintéticas de `GET /seguimiento/me/resumen`,
 * con la forma de `consultar-resumen-seguimiento.use-case.ts` y sus
 * pruebas (`Brisa-Backend/develop`). Ningún dato real.
 */

export const CALCULATED_AT = '2026-12-06T05:15:40.000Z';

// Identificadores técnicos que nunca deben aparecer en pantalla.
export const TECHNICAL_IDS = Object.freeze(['unidad-actual-u2', 'unidad-cerrada-u1']);

const state = (estado = 'ACTUALIZADO', fecha = CALCULATED_AT) => ({
  estado_indicador: estado,
  fecha_ultimo_calculo: fecha,
});

// Contrato completo, como el de la prueba HTTP del backend.
export function fullSummary(overrides = {}) {
  return {
    unidad_actual: {
      id_unidad_temporal: 'unidad-actual-u2',
      nombre_unidad: 'Semana 2',
      orden_unidad: 2,
    },
    racha: {
      disponible: true,
      valor: 5,
      maximo_historico: 9,
      estado_racha: 'ACTIVA',
      ...state(),
    },
    tendencia_consumo: {
      disponible: true,
      valor: 'REDUCCION',
      tipo_valor: 'PROVISIONAL',
      ...state(),
    },
    adherencia: {
      disponible: true,
      valor: 71.9,
      tipo_valor: 'PROVISIONAL',
      ...state('DESACTUALIZADO'),
    },
    estado_emocional_predominante: {
      disponible: true,
      valor: [{ codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' }],
      ...state(),
    },
    ultimo_progreso: {
      disponible: true,
      id_unidad_temporal: 'unidad-cerrada-u1',
      puntaje: 68,
      nivel: 'AVANZADO',
      sin_participacion: false,
      ...state(),
    },
    retroalimentacion: {
      disponible: true,
      id_unidad_temporal: 'unidad-cerrada-u1',
      mensaje: 'Vas por buen camino',
      version_plantilla: 1,
      provisional: true,
      ...state(),
    },
    fecha_generacion: '2026-12-06T14:00:00.000Z',
    ...overrides,
  };
}

// Lectura por defecto del backend sin ningún dato (caso «vacío» de sus pruebas).
export function emptySummary() {
  const none = state('DESACTUALIZADO', null);
  return {
    unidad_actual: null,
    racha: {
      disponible: false,
      valor: 0,
      maximo_historico: 0,
      estado_racha: 'SIN_RACHA',
      ...none,
    },
    tendencia_consumo: {
      disponible: false,
      valor: 'NO_CALCULADA',
      tipo_valor: null,
      ...none,
    },
    adherencia: { disponible: false, valor: null, tipo_valor: null, ...none },
    estado_emocional_predominante: { disponible: false, valor: [], ...none },
    ultimo_progreso: {
      disponible: false,
      id_unidad_temporal: null,
      puntaje: null,
      nivel: null,
      sin_participacion: false,
      ...none,
    },
    retroalimentacion: {
      disponible: false,
      id_unidad_temporal: null,
      mensaje: null,
      version_plantilla: null,
      provisional: null,
      ...none,
    },
    fecha_generacion: '2026-12-06T14:00:00.000Z',
  };
}

// Cambia un indicador del resumen completo sin repetir el resto.
export function withIndicator(key, changes, base = fullSummary()) {
  return { ...base, [key]: { ...base[key], ...changes } };
}

// Todos los indicadores con el mismo estado de cálculo.
export function allInState(estado, base = fullSummary()) {
  const keys = [
    'racha',
    'tendencia_consumo',
    'adherencia',
    'estado_emocional_predominante',
    'ultimo_progreso',
    'retroalimentacion',
  ];
  return keys.reduce((data, key) => withIndicator(key, { estado_indicador: estado }, data), base);
}
