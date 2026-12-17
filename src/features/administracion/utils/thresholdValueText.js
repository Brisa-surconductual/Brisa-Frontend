import {
  COMPLIANCE_REFERENCE_LABEL,
  PROGRESS_LEVEL_LABEL,
  THRESHOLD_EDITOR as E,
  UNIT_LABEL,
  WEIGHT_LABEL,
} from '../types/thresholdSettings.js';

// Unidad del backend, legible: solo se agregan tildes a las conocidas.
export const unitLabel = (unit) => UNIT_LABEL[unit] ?? unit;

const row = (key, label, value) => Object.freeze({ key, label, value });

/*
 * Valor vigente de un parámetro como filas { etiqueta, valor } de solo
 * lectura. Los números se muestran con punto decimal, igual que se
 * escriben en el editor. Las claves de PUNTAJE_EMOCIONAL se muestran
 * tal como llegan: no hay un catálogo propio de estados.
 */
export function describeThresholdValue(parameter, value) {
  switch (parameter.editor) {
    case E.NUMBER:
      return [row('value', null, String(value))];
    case E.WEIGHTS:
      return parameter.keys.map((key) => row(key, WEIGHT_LABEL[key] ?? key, String(value[key])));
    case E.PROGRESS_RANGES:
      return value.map(({ nivel, min, max }) => row(nivel, PROGRESS_LEVEL_LABEL[nivel] ?? nivel, `${min} a ${max}`));
    case E.EMOTIONAL_SCORES:
      return Object.entries(value).map(([code, score]) => row(code, code, String(score)));
    case E.COMPLIANCE_REFERENCE:
      return [row('value', null, COMPLIANCE_REFERENCE_LABEL[value] ?? value)];
    default:
      return [];
  }
}
