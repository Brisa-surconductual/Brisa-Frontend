/*
 * Solo para pruebas (no lo importa ningún módulo de la aplicación).
 * Respuestas con la forma del contrato HTTP real de RF-132, RF-140 y
 * RF-141 en el backend (develop): adherencia en escala 0–100 con un
 * decimal (RF-67), `total_sin_participacion`, niveles oficiales y series
 * construidas sobre el catálogo del cronograma. Los valores son
 * ilustrativos y fijos; no son datos de ninguna cohorte real.
 */
export const COHORT_ID = '6a1f0c2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b';
export const OTHER_COHORT_ID = '9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
export const SCHEDULE_ID = 'f1e2d3c4-b5a6-4978-8a6b-5c4d3e2f1a0b';
export const UPDATED_AT = '2026-12-20T05:20:00.000Z';

const unit = (id, etiqueta, orden) =>
  Object.freeze({ id_unidad_temporal: id, etiqueta, orden });

// Catálogo del cronograma (listScheduleUnits): el UUID no indica el orden.
export const SCHEDULE_UNITS = Object.freeze([
  unit('d4c3b2a1-0f9e-4d8c-9b7a-6f5e4d3c2b01', 'Unidad 1', 1),
  unit('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c02', 'Unidad 2', 2),
  unit('7e6d5c4b-3a2f-4e1d-8c0b-9a8f7e6d5c03', 'Unidad 3', 3),
  unit('0a9b8c7d-6e5f-4a4b-9c3d-2e1f0a9b8c04', 'Unidad 4', 4),
]);

export const UNIT_IDS = Object.freeze(
  SCHEDULE_UNITS.map(({ id_unidad_temporal: id }) => id),
);

export const BEHAVIORAL_DATA = Object.freeze({
  total_usuarios_activos: 5,
  distribucion_niveles_progreso: Object.freeze([
    Object.freeze({ nivel: 'INICIAL', total_usuarios: 2 }),
    Object.freeze({ nivel: 'AVANZADO', total_usuarios: 2 }),
  ]),
  total_sin_participacion: 1,
  tasa_adherencia_promedio: 68.4,
  alertas_inactividad_pendientes: 1,
  alertas_craving_pendientes: 2,
  fecha_actualizacion: UPDATED_AT,
});

// Campos individuales: la interfaz debe descartarlos siempre.
export const FORBIDDEN_FIELDS = Object.freeze({
  participantes: Object.freeze([
    Object.freeze({
      id_usuario: '00000000-0000-4000-8000-0000000000aa',
      codigo: 'P-0000AAAA',
      nombre: 'Participante ficticio',
      correo: 'ficticio@example.com',
      nivel_progreso: 'INICIAL',
    }),
  ]),
});

// GET /vista-agregada: 200 DISPONIBLE/ACTUALIZADO.
export function behavioralResponse(changes = {}, cohortId = COHORT_ID) {
  return {
    id_cohorte: cohortId,
    estado: 'DISPONIBLE',
    estado_agregacion: 'ACTUALIZADO',
    ultimo_timestamp_disponible: UPDATED_AT,
    motivo_sin_datos: null,
    mensaje: null,
    datos: { ...BEHAVIORAL_DATA },
    ...changes,
  };
}

// 200 sin consolidar (sin filtros).
export const BEHAVIORAL_PENDING = Object.freeze({
  id_cohorte: COHORT_ID,
  estado: 'NO_DISPONIBLE',
  estado_agregacion: 'PENDIENTE',
  ultimo_timestamp_disponible: null,
  motivo_sin_datos: 'SIN_CONSOLIDAR',
  mensaje:
    'La cohorte activa no cuenta todavía con indicadores consolidados para esta vista.',
  datos: null,
});

// 503 con la última copia válida.
export const BEHAVIORAL_STALE = Object.freeze({
  id_cohorte: COHORT_ID,
  estado: 'DESACTUALIZADA',
  estado_agregacion: 'ERROR_ACTUALIZACION',
  ultimo_timestamp_disponible: '2026-12-19T22:00:00.000Z',
  motivo_sin_datos: null,
  mensaje: 'El módulo de origen de la vista conductual no está disponible en este momento.',
  datos: Object.freeze({
    ...BEHAVIORAL_DATA,
    tasa_adherencia_promedio: 34,
    fecha_actualizacion: '2026-12-19T22:00:00.000Z',
  }),
});

// 503 sin copia válida.
export const BEHAVIORAL_UNAVAILABLE = Object.freeze({
  id_cohorte: COHORT_ID,
  estado: 'NO_DISPONIBLE',
  estado_agregacion: 'ERROR_ACTUALIZACION',
  ultimo_timestamp_disponible: null,
  motivo_sin_datos: null,
  mensaje: 'El módulo de origen de la vista conductual no está disponible en este momento.',
  datos: null,
});

// 200 con filtros y sin datos para la combinación.
export function behavioralNoFilterResults(applied, omitted = []) {
  return {
    id_cohorte: COHORT_ID,
    estado: 'DISPONIBLE',
    estado_agregacion: 'PENDIENTE',
    ultimo_timestamp_disponible: null,
    motivo_sin_datos: 'SIN_CONSOLIDAR',
    mensaje:
      'No se encontraron datos agregados para la combinación de filtros seleccionada.',
    datos: null,
    filtros_aplicados: applied,
    filtros_omitidos: omitted,
  };
}

const LEVELS = Object.freeze([
  { INICIAL: 3, EN_AVANCE: 1 },
  { INICIAL: 2, EN_AVANCE: 1, AVANZADO: 1 },
  { INICIAL: 1, AVANZADO: 2, COMPLETADO: 1 },
  { EN_AVANCE: 1, AVANZADO: 1, COMPLETADO: 2 },
]);
const ADHERENCE = Object.freeze([40.5, 52, 61.3, 68.4]);
const CRAVING = Object.freeze([6.25, 5.5, 4.75, 4]);

/*
 * GET /evolucion: 200 ACTUALIZADO con `transcurridas` unidades del
 * catálogo. `gaps`: índices sin datos consolidados. `filters`: el
 * `filtros_aplicados` del backend (incluir_historicas=false recorta la
 * serie a la última unidad, como construirEvolucionTemporal()).
 */
export function evolutionResponse({
  transcurridas = 3,
  gaps = [],
  filters,
  cohortId = COHORT_ID,
} = {}) {
  const all = UNIT_IDS.slice(0, transcurridas);
  const latest = filters?.incluir_historicas === false;
  const selected = latest ? all.slice(-1) : all;
  const point = (id) => {
    const i = UNIT_IDS.indexOf(id);
    return gaps.includes(i)
      ? { adherencia: null, niveles: {}, craving: null }
      : { adherencia: ADHERENCE[i], niveles: LEVELS[i], craving: CRAVING[i] };
  };

  return {
    id_cohorte: cohortId,
    estado: 'ACTUALIZADO',
    datos: {
      fecha_actualizacion: UPDATED_AT,
      id_ultima_unidad_transcurrida: all.at(-1) ?? null,
      indicadores: selected.map((id) => ({
        id_unidad_temporal: id,
        adherencia_promedio: point(id).adherencia,
        nivel_progreso_distribucion: point(id).niveles,
        craving_promedio: point(id).craving,
        alertas_pendientes: { INACTIVIDAD: 0, CRAVING_ELEVADO: 1 },
      })),
    },
    serie_unidades_temporales: selected,
    serie_adherencia_promedio: selected.map((id) => point(id).adherencia),
    serie_nivel_progreso_distribucion: selected.map((id) => point(id).niveles),
    serie_craving_promedio: selected.map((id) => point(id).craving),
    unidades_con_datos_insuficientes: selected.filter((id) =>
      gaps.includes(UNIT_IDS.indexOf(id)),
    ),
    fecha_actualizacion: UPDATED_AT,
    ...(filters && { filtros_aplicados: filters }),
    ...(all.length < 2 && {
      mensaje:
        'La cohorte activa aún no cuenta con suficientes unidades temporales transcurridas para mostrar una evolución. La vista estará disponible a partir de la segunda unidad temporal del programa.',
    }),
  };
}

// 200 PENDIENTE de RF-141.
export const EVOLUTION_PENDING = Object.freeze({
  id_cohorte: COHORT_ID,
  estado: 'PENDIENTE',
  datos: null,
  serie_unidades_temporales: [],
  serie_adherencia_promedio: [],
  serie_nivel_progreso_distribucion: [],
  serie_craving_promedio: [],
  unidades_con_datos_insuficientes: [],
  fecha_actualizacion: null,
  mensaje: 'La cohorte todavía no cuenta con una evolución consolidada.',
});
