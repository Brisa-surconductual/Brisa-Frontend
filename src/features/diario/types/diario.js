// RF-45: el contador cambia de aspecto desde esta cantidad de palabras.
export const UMBRAL_ADVERTENCIA = 80;

// Códigos de error del backend del diario (contrato: descripción del PR #114).
export const CODIGO_DIARIO = Object.freeze({
  TEXTO_FUERA_DE_LIMITE: 'DIARIO_TEXTO_FUERA_DE_LIMITE',
  ESTADO_INVALIDO: 'DIARIO_ESTADO_EMOCIONAL_INVALIDO',
  DESEO_INVALIDO: 'DIARIO_DESEO_INVALIDO',
  CONSENTIMIENTO_NO_VIGENTE: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
  SUGERENCIA_INVALIDA: 'DIARIO_SUGERENCIA_INVALIDA',
  CATALOGO_NO_VIGENTE: 'DIARIO_CATALOGO_NO_VIGENTE',
  NO_DISPONIBLE: 'DIARIO_NO_DISPONIBLE',
});

// Textos normativos (RF-40, RF-42, RF-45, RF-46, RF-103), verbatim.
export const TEXTO_DIARIO = Object.freeze({
  VACIO: 'La entrada del diario no puede estar vacía.',
  SOBRE_LIMITE:
    'El contenido de la entrada supera el límite de palabras permitido. Por favor, reduzca el contenido antes de continuar.',
  SIN_ESTADO: 'Debe seleccionar un estado emocional para continuar.',
  SIN_DESEO:
    'Indica tu nivel de deseo de consumo (puedes elegir "No estoy seguro") para guardar tu entrada',
  SIN_CONEXION:
    'No fue posible registrar la entrada del diario. Verifique su conexión e intente nuevamente.',
});

export const ESCALA_DESEO = Object.freeze([1, 2, 3, 4, 5]);

// RF-47: textos del historial, verbatim.
export const TEXTO_HISTORIAL = Object.freeze({
  VACIO:
    'Aún no tienes entradas registradas en tu diario. Puedes crear tu primera entrada cuando lo desees.',
  SIN_RESULTADOS:
    'No se encontraron entradas que coincidan con los filtros seleccionados.',
  FUERA_DE_RANGO:
    'No hay más entradas disponibles para los criterios de consulta actuales.',
  RANGO_INVALIDO:
    'El rango de fechas es inválido. La fecha de inicio debe ser igual o anterior a la fecha de fin.',
  FALLO_CARGA:
    'No fue posible cargar el historial del diario en este momento. Intente nuevamente más tarde.',
});

// RF-49: rutas del portal que usa la nube de palabras.
export const RUTA_NUEVA_ENTRADA = '/app/estudiante/diario/nueva';
export const RUTA_SOS = '/app/estudiante/sos';
export const RUTAS_CRONOGRAMA = Object.freeze([
  '/app/estudiante',
  '/app/estudiante/cronograma/contenido-vigente',
]);
// Lista de permitidas: en cualquier otra pantalla la nube no se muestra.
export const RUTAS_CON_NUBE = Object.freeze([
  ...RUTAS_CRONOGRAMA,
  '/app/estudiante/diario',
]);

export const ORIGEN_EVALUACION = Object.freeze({
  LOGIN: 'LOGIN',
  REAPERTURA: 'REAPERTURA',
  CHAT: 'CHAT',
  CRONOGRAMA: 'CRONOGRAMA',
});

// Mínimo entre evaluaciones por REAPERTURA o CRONOGRAMA.
export const INTERVALO_EVALUACION_MS = 5 * 60 * 1000;

// Lo emite el chat al salir de una sesión completada. Las features no se
// importan entre sí: el mismo texto vive en `features/chat` y una prueba en
// cada lado lo fija.
export const EVENTO_CHAT_COMPLETADO = 'brisa:chat-sesion-completada-salida';

export const MAXIMO_PALABRAS_SUGERIDAS = 3;

// `apiClient` no tiene límite: una petición colgada dejaría la hoja sin cerrar
// o impediría las evaluaciones siguientes.
export const TIEMPO_LIMITE_SUGERENCIA_MS = 15000;

// Textos provisionales del prototipo M02 (aclaración para psicología).
export const TITULO_SUGERENCIA = Object.freeze({
  CONSUMO_REPORTADO: 'Después de una recaída, escribe sin juzgarte',
  SESION_COMPLETADA: 'Acabas de terminar una sesión, ¿qué te llevas?',
  NUEVA_UNIDAD_TEMPORAL: 'Empieza una semana nueva, ¿qué te propones?',
  INACTIVIDAD_3_DIAS: 'Hace unos días que no escribes, ¿cómo has estado?',
});

export const TEXTO_SUGERENCIA = Object.freeze({
  SUBTITULO:
    'Elige hasta 3 palabras para empezar tu entrada, o ignora esta sugerencia.',
  ESCRIBIR: 'Escribir',
  IGNORAR: 'Ignorar',
  CERRAR: 'Cerrar sugerencia',
  limite: (maximo) => `Puedes elegir hasta ${maximo} palabras.`,
});
