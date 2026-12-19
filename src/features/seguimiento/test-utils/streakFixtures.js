/*
 * Datos SINTÉTICOS para pruebas de RF-59 (C-ORG-6). No se importan desde
 * código de producción.
 */

export function streakResponse(overrides = {}) {
  return {
    racha_activa: 5,
    estado_racha: 'ACTIVA',
    maximo_historico_racha: 9,
    fecha_ultimo_consumo: '2026-11-29',
    fecha_ultima_ruptura: '2026-11-29',
    causa_ultima_ruptura: 'CONSUMO',
    estado_indicador: 'ACTUALIZADO',
    fecha_ultimo_calculo: '2026-12-06T05:15:40.000Z',
    ...overrides,
  };
}

// Lectura por defecto del backend cuando el estudiante aún no tiene racha.
export const noStreakCalculation = (overrides = {}) =>
  streakResponse({
    racha_activa: 0,
    estado_racha: 'SIN_RACHA',
    maximo_historico_racha: 0,
    fecha_ultimo_consumo: null,
    fecha_ultima_ruptura: null,
    causa_ultima_ruptura: null,
    estado_indicador: 'DESACTUALIZADO',
    fecha_ultimo_calculo: null,
    ...overrides,
  });

export const resetByConsumption = (overrides = {}) =>
  streakResponse({
    racha_activa: 0,
    estado_racha: 'SIN_RACHA',
    fecha_ultimo_consumo: '2026-12-05',
    fecha_ultima_ruptura: '2026-12-05',
    causa_ultima_ruptura: 'CONSUMO',
    ...overrides,
  });

export const resetByAbsence = (overrides = {}) =>
  streakResponse({
    racha_activa: 0,
    estado_racha: 'SIN_RACHA',
    fecha_ultimo_consumo: '2026-11-20',
    fecha_ultima_ruptura: '2026-12-04',
    causa_ultima_ruptura: 'AUSENCIA_PROLONGADA',
    ...overrides,
  });
