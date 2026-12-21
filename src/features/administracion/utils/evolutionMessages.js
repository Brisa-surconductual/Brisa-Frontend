// Mensajes de los flujos alternos de RF-141. Si el backend envía su
// `mensaje`, la pantalla muestra el del backend (C-ERR-1).
export const EVOLUTION_MESSAGE = Object.freeze({
  PENDING: 'La cohorte todavía no cuenta con una evolución consolidada.',
  NO_DATA:
    'Ninguna unidad temporal transcurrida cuenta todavía con datos consolidados por el módulo de seguimiento.',
  LATEST_NO_DATA:
    'La última unidad temporal transcurrida no cuenta todavía con datos consolidados por el módulo de seguimiento.',
  LATEST_ONLY:
    'Se muestra únicamente la última unidad temporal transcurrida, tal como la entrega el servidor. Para ver la evolución completa, consulte todas las unidades transcurridas.',
  FILTER_ERROR:
    'Los filtros solicitados no están disponibles para la evolución temporal.',
  DEMO_UNAVAILABLE:
    'Las cohortes de la demostración son ficticias. La evolución temporal solo funciona con cohortes reales: aquí no se consulta ninguna serie ni se muestran datos ficticios.',
  INSUFFICIENT_UNITS:
    'La cohorte activa aún no cuenta con suficientes unidades temporales transcurridas para mostrar una evolución. La vista estará disponible a partir de la segunda unidad temporal del programa.',
  GAPS: 'Una o más unidades temporales de la serie no cuentan con datos consolidados y se representan como un vacío en la evolución.',
  NO_FILTER_RESULTS:
    'No se encontraron datos para la combinación de filtros seleccionada en ninguna unidad temporal de la cohorte.',
  NOT_FOUND:
    'No existe una cohorte activa disponible para mostrar la evolución temporal de indicadores.',
  FORBIDDEN:
    'No tiene permisos para consultar la evolución temporal de indicadores de la cohorte.',
  UNAVAILABLE:
    'El módulo de seguimiento no está disponible en este momento. No es posible construir la evolución temporal de indicadores. Intente nuevamente más tarde.',
  ERROR:
    'No fue posible construir la evolución temporal de indicadores en este momento. Intente nuevamente más tarde.',
});
