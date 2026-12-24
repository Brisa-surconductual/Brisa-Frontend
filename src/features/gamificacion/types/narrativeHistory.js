// RF-119: eventos de la historia y de Brisa, con los nombres del contrato.
export const NARRATIVE_EVENT_LABEL = Object.freeze({
  INICIALIZACION_CRONOGRAMA: 'Inicio de la historia',
  AVANCE_CAPITULO: 'Avance de capítulo',
  DESBLOQUEO_LOGRO: 'Logro desbloqueado',
  CAMBIO_ETAPA: 'Brisa cambió de etapa',
  GRADUACION_SIMBOLICA: 'Graduación simbólica',
  ACTIVACION_MODULO: 'Gamificación activada',
  DESACTIVACION_MODULO: 'Gamificación desactivada',
  GESTION_RECURSO_BRISA: 'Cambio en un recurso de Brisa',
});

// Los cambios de Brisa son del equipo, no de un participante.
export const PARTICIPANT_EVENT_OPTIONS = Object.freeze(
  Object.entries(NARRATIVE_EVENT_LABEL)
    .filter(([value]) => value !== 'GESTION_RECURSO_BRISA')
    .map(([value, label]) => Object.freeze({ value, label })),
);

export const NARRATIVE_FIELD_LABEL = Object.freeze({
  capitulo_activo: 'Capítulo activo',
  fase: 'Fase',
  etapa: 'Etapa',
  estado_perfil: 'Estado de la historia',
  desfase_unidades: 'Semanas de desfase',
  id_logro: 'Logro',
  estado_recurso: 'Estado del recurso',
  id_version: 'Versión publicada',
  version: 'Número de versión',
});

export const NARRATIVE_VALUE_LABEL = Object.freeze({
  INICIO: 'Inicio',
  DESARROLLO: 'Desarrollo',
  CIERRE: 'Cierre',
  SEMILLA: 'Semilla',
  BROTE: 'Brote',
  PLANTA_JOVEN: 'Planta joven',
  PLANTA_MADURA: 'Planta madura',
  FLORACION: 'Floración',
  ACTIVO: 'Activa',
  DESACTIVADO: 'Desactivada',
  GRADUADO: 'Graduada',
  BORRADOR: 'Borrador',
  PUBLICADO: 'Publicado',
  ARCHIVADO: 'Archivado',
});

export const NARRATIVE_PAGE_SIZE = 20;
