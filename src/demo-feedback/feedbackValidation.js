export const FEEDBACK_LIMITS = Object.freeze({
  minScore: 1,
  maxScore: 10,
  maxComment: 2000,
});

// Calificación obligatoria y, además, una acción o un comentario.
export function validateFeedback({ satisfaccion, accion, comentario }) {
  const errors = {};
  const texto = comentario.trim();

  if (
    !Number.isInteger(satisfaccion) ||
    satisfaccion < FEEDBACK_LIMITS.minScore ||
    satisfaccion > FEEDBACK_LIMITS.maxScore
  ) {
    errors.satisfaccion = 'Elige una calificación del 1 al 10.';
  }

  if (!accion && !texto) {
    errors.accion = 'Selecciona una acción o escribe un comentario.';
  }

  if (texto.length > FEEDBACK_LIMITS.maxComment) {
    errors.comentario = `Máximo ${FEEDBACK_LIMITS.maxComment} caracteres.`;
  }

  return errors;
}
