import { THRESHOLD_EDITOR } from '../../types/thresholdSettings.js';

import { ComplianceReferenceEditor } from './ComplianceReferenceEditor.jsx';
import { EmotionalScoresEditor } from './EmotionalScoresEditor.jsx';
import { NumericThresholdEditor } from './NumericThresholdEditor.jsx';
import { ProgressRangesEditor } from './ProgressRangesEditor.jsx';
import { WeightsThresholdEditor } from './WeightsThresholdEditor.jsx';

// Editor por forma de valor: agregar una forma es agregar un componente.
export const THRESHOLD_EDITORS = Object.freeze({
  [THRESHOLD_EDITOR.NUMBER]: NumericThresholdEditor,
  [THRESHOLD_EDITOR.WEIGHTS]: WeightsThresholdEditor,
  [THRESHOLD_EDITOR.PROGRESS_RANGES]: ProgressRangesEditor,
  [THRESHOLD_EDITOR.EMOTIONAL_SCORES]: EmotionalScoresEditor,
  [THRESHOLD_EDITOR.COMPLIANCE_REFERENCE]: ComplianceReferenceEditor,
});
