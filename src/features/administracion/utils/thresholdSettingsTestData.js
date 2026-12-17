/*
 * Datos sintéticos SOLO para pruebas de la configuración de parámetros
 * (RF-79, RF-136): los valores que siembra la migración de M05. La
 * aplicación nunca los usa: los valores vigentes vienen del GET.
 */
export const SEED_VALUES = Object.freeze({
  CRAVING_ELEVADO: 3,
  INACTIVIDAD: 7,
  AUSENCIA_RUPTURA_RACHA: 2,
  NIVEL_CRAVING_SOS: 3,
  CLASIFICACION_PROGRESO: [
    { nivel: 'INICIAL', min: 0, max: 25 },
    { nivel: 'EN_AVANCE', min: 25, max: 50 },
    { nivel: 'AVANZADO', min: 50, max: 75 },
    { nivel: 'COMPLETADO', min: 75, max: 100 },
  ],
  UMBRAL_TENDENCIA: 10,
  RANGO_FRECUENCIA_DIARIA: 50,
  MINIMO_ENTRADAS_ANALISIS: 5,
  PESOS_ADHERENCIA: { chat: 0.5, diario: 0.3, gamificacion: 0.1, notificaciones: 0.1 },
  PESOS_PROGRESO: { consumo: 0.4, adherencia: 0.4, emocional: 0.2 },
  PUNTAJE_EMOCIONAL: { MOTIVADO: 100, NEUTRO: 60, IRRITABLE: 40, TRISTE: 30, ANSIOSO: 20 },
  REFERENCIA_CUMPLIMIENTO_DIARIO: 'OPTIMO',
  HORAS_ABANDONO_SESION: 24,
});

const UNITS = Object.freeze({
  CRAVING_ELEVADO: 'puntaje', INACTIVIDAD: 'dias', AUSENCIA_RUPTURA_RACHA: 'dias', NIVEL_CRAVING_SOS: 'puntaje',
  CLASIFICACION_PROGRESO: 'porcentaje', UMBRAL_TENDENCIA: 'porcentaje', RANGO_FRECUENCIA_DIARIA: 'episodios',
  MINIMO_ENTRADAS_ANALISIS: 'entradas', PESOS_ADHERENCIA: 'proporcion', PESOS_PROGRESO: 'proporcion',
  PUNTAJE_EMOCIONAL: 'puntaje', REFERENCIA_CUMPLIMIENTO_DIARIO: 'categoria', HORAS_ABANDONO_SESION: 'horas',
});

export function thresholdsResponse(overrides = {}) {
  return {
    items: Object.keys(SEED_VALUES).map((type) => ({
      tipo_umbral: type,
      valor: structuredClone(overrides[type] ?? SEED_VALUES[type]),
      unidad_medida: UNITS[type],
      fecha_actualizacion: '2026-12-01T12:00:00.000Z',
    })),
  };
}

