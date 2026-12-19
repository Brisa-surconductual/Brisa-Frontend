/*
 * Respuestas sintéticas de `GET /seguimiento/me/historico` (RF-71, RF-76)
 * con la forma de `construirHistorico` en `Brisa-Backend/develop`. Ningún
 * dato real: solo para pruebas.
 */

export const IN_PROGRESS_MESSAGE =
  'Esta unidad está en proceso. Los valores definitivos estarán disponibles cuando termine.';
export const CLOSURE_PENDING_MESSAGE =
  'Esta unidad ya terminó y su cierre está pendiente. Los valores definitivos estarán disponibles pronto.';
export const EMPTY_MESSAGE = 'Aún no hay métricas históricas disponibles.';

// Identificadores y códigos que nunca deben verse en la pantalla.
export const TECHNICAL_IDS = Object.freeze(['u-1', 'u-2', 'u-3', 'u-4', 'ANSIOSO', 'NEUTRO']);

const VALUE = Object.freeze({
  CONSUMO: 12.5,
  ADHERENCIA: 80.5,
  CRAVING: 2.75,
  PROGRESO: 68,
  ESTADO_EMOCIONAL: null,
});

const EXTRAS = Object.freeze({
  CONSUMO: () => ({ tendencia: 'REDUCCION' }),
  PROGRESO: () => ({ nivel: 'AVANZADO', sin_participacion: false }),
  ESTADO_EMOCIONAL: () => ({
    estados_predominantes: [{ codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' }],
    distribucion: [
      { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad', porcentaje: 60 },
      { codigo: 'NEUTRO', etiqueta: 'Tranquilo', porcentaje: 40 },
    ],
  }),
});

const DAYS = Object.freeze([
  ['2026-11-02', '2026-11-08'],
  ['2026-11-09', '2026-11-15'],
  ['2026-11-16', '2026-11-22'],
  ['2026-11-23', '2026-11-29'],
]);

// Unidad cerrada con su valor definitivo.
export function closedUnit(indicator, order = 1, overrides = {}) {
  const [start, end] = DAYS[(order - 1) % DAYS.length];

  return {
    id_unidad_temporal: `u-${order}`,
    orden_unidad: order,
    nombre_unidad: `Semana ${order}`,
    fecha_inicio_unidad: start,
    fecha_fin_unidad: end,
    valor: VALUE[indicator],
    tipo_valor: 'DEFINITIVO',
    estado: 'CALCULADA',
    causa: null,
    mensaje: null,
    ...(EXTRAS[indicator]?.() ?? {}),
    ...overrides,
  };
}

// Unidad en curso: el backend la entrega PROVISIONAL, con su mensaje.
export function openUnit(indicator, order = 4, overrides = {}) {
  return closedUnit(indicator, order, {
    tipo_valor: 'PROVISIONAL',
    mensaje: IN_PROGRESS_MESSAGE,
    ...overrides,
  });
}

// Sin dato: `NO_CALCULADA` con su causa (y sin datos emocionales).
export function withoutData(indicator, cause = 'DATOS_INSUFICIENTES') {
  const empty =
    indicator === 'ESTADO_EMOCIONAL'
      ? { estados_predominantes: [], distribucion: [] }
      : { valor: null };
  return { ...empty, estado: 'NO_CALCULADA', causa: cause };
}

export const history = (indicator, unidades, mensaje = null) => ({
  indicador: indicator,
  unidades,
  mensaje,
});

/*
 * Tres unidades cerradas y una abierta, como el escenario del requerimiento.
 * El puntaje solo existe al cierre: en PROGRESO la abierta llega sin dato.
 */
export function programHistory(indicator) {
  const open =
    indicator === 'PROGRESO' ? withoutData(indicator, 'UNIDAD_EN_CURSO') : {};

  return history(indicator, [
    closedUnit(indicator, 1),
    closedUnit(indicator, 2),
    closedUnit(indicator, 3),
    openUnit(indicator, 4, open),
  ]);
}

export const emptyHistory = (indicator) => history(indicator, [], EMPTY_MESSAGE);
