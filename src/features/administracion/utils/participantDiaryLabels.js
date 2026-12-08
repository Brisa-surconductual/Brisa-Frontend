/*
 * Etiquetas de una entrada del diario en la consulta administrativa
 * (RF-48, RF-52). Solo dan formato; no modifican el contenido.
 */
export const cravingLabel = ({ cravingUnsure, cravingLevel }) =>
  cravingUnsure ? 'No estoy seguro' : `${cravingLevel} de 5`;

export const wordCountLabel = (count) => `${count} ${count === 1 ? 'palabra' : 'palabras'}`;
