// Filtros de las vistas agregadas de cohorte que el backend ya admite
// (RF-135, confirmados con M-08 para RF-132 y RF-141).

// `modalidad_terapeutica`. «Todas» no se envía: es la consulta sin filtro.
export const THERAPY_MODALITY = Object.freeze({
  GROUP: 'GRUPAL',
  PERSONALIZED: 'PERSONALIZADA',
});

export const THERAPY_MODALITY_LABEL = Object.freeze({
  [THERAPY_MODALITY.GROUP]: 'Grupal',
  [THERAPY_MODALITY.PERSONALIZED]: 'Personalizada',
});

// Valor del selector que equivale a no filtrar.
export const ALL_OPTION = '';

/*
 * Alcance de la evolución temporal (`incluir_historicas` de RF-141):
 * - ALL (predeterminado): no se envía el parámetro y el backend devuelve
 *   todas las unidades transcurridas;
 * - LATEST: `incluir_historicas=false`, solo la última unidad
 *   transcurrida.
 * No tiene relación con incluir cohortes inactivas.
 */
export const EVOLUTION_SCOPE = Object.freeze({
  ALL: 'ALL',
  LATEST: 'LATEST',
});

// Nombres de los campos de filtro del contrato, con su etiqueta visible.
export const AGGREGATE_FILTER_FIELD_LABEL = Object.freeze({
  modalidad_terapeutica: 'Modalidad terapéutica',
  id_unidad_temporal: 'Unidad temporal',
  fecha_inicio: 'Fecha de inicio',
  fecha_fin: 'Fecha de fin',
  incluir_historicas: 'Unidades consultadas',
});
