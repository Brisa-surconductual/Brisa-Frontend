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
