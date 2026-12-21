/*
 * Adherencia agregada (RF-67, RF-132, RF-141): el backend la entrega en
 * escala 0–100 con un decimal. Solo se presenta como porcentaje: no se
 * multiplica, no se convierte a fracción y un null nunca se muestra como
 * 0 (quien llama decide el texto de «no disponible»).
 */
const PERCENT = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Compatible con Intl.NumberFormat: `format(value)`.
export const ADHERENCE_FORMAT = Object.freeze({
  format: (value) => `${PERCENT.format(value)}\u00a0%`,
});

// Valor de adherencia válido del contrato: número finito entre 0 y 100.
export const isAdherence = (value) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 100;
