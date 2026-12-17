import { TextField } from '@/shared/components/ui/TextField/index.js';

import { unitLabel } from '../../utils/thresholdValueText.js';

// Parámetro numérico con mínimo, máximo y, si aplica, solo enteros.
export function NumericThresholdEditor({ idBase, item, disabled, onChange }) {
  const { parameter } = item;
  const kind = parameter.integer ? 'número entero' : 'admite decimales con punto';

  return (
    <TextField
      id={`${idBase}-valor`}
      label="Nuevo valor"
      inputMode={parameter.integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      value={item.draft}
      disabled={disabled}
      error={item.errors.value ?? ''}
      hint={`Entre ${parameter.min} y ${parameter.max}, ${kind}. Unidad: ${unitLabel(item.unit)}.`}
      onChange={(event) => onChange('value', event.target.value)}
    />
  );
}
