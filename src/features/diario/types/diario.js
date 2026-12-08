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
  // RF-52 (Restricciones): advertencia permanente del editor.
  ADVERTENCIA_PRIVACIDAD:
    'No escribas nombres, teléfonos ni datos que permitan identificarte',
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

// RF-49: origen que se informa al backend al pedir la evaluación.
export const ORIGEN_EVALUACION = Object.freeze({
  // También tras iniciar sesión: el backend los evalúa igual.
  REAPERTURA: 'REAPERTURA',
  CHAT: 'CHAT',
});

// RF-49: pantallas donde puede aparecer la nube. Nunca en el chat, el SOS ni
// mientras se escribe una entrada.
export const RUTAS_CON_NUBE = Object.freeze([
  '/app/estudiante',
  '/app/estudiante/cronograma/contenido-vigente',
  '/app/estudiante/diario',
]);

export const MAXIMO_PALABRAS_SUGERIDAS = 3;

// Textos del prototipo M02, pendientes de validar con psicología.
export const TITULO_SUGERENCIA = Object.freeze({
  CONSUMO_REPORTADO: 'Después de una recaída, escribe sin juzgarte',
  SESION_COMPLETADA: 'Acabas de terminar una sesión, ¿qué te llevas?',
  NUEVA_UNIDAD_TEMPORAL: 'Empieza una semana nueva, ¿qué te propones?',
  INACTIVIDAD_3_DIAS: 'Hace unos días que no escribes, ¿cómo has estado?',
});

export const TEXTO_SUGERENCIA = Object.freeze({
  ESCRIBIR: 'Escribir',
  CERRAR: 'Cerrar sugerencia',
  ayuda: (maximo) => `Elige hasta ${maximo} palabras para empezar tu entrada.`,
  completa: (maximo) => `Ya elegiste ${maximo}. Quita una para cambiarla.`,
});
