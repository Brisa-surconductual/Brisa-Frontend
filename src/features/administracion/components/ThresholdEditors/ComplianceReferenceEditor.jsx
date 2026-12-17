import { SelectField } from '@/shared/components/ui/SelectField/index.js';

import { COMPLIANCE_REFERENCE, COMPLIANCE_REFERENCE_LABEL } from '../../types/thresholdSettings.js';

const OPTIONS = Object.freeze(
  COMPLIANCE_REFERENCE.map((value) => Object.freeze({ value, label: COMPLIANCE_REFERENCE_LABEL[value] })),
);

// Solo OPTIMO o MINIMO, con un selector nativo accesible.
export function ComplianceReferenceEditor({ idBase, item, disabled, onChange }) {
  return (
    <SelectField
      id={`${idBase}-valor`}
      label="Nueva referencia"
      options={OPTIONS}
      value={item.draft}
      disabled={disabled}
      error={item.errors.value ?? ''}
      onChange={(event) => onChange('value', event.target.value)}
    />
  );
}
