import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import {
  PERMISSION_SCOPE,
  PERMISSION_SCOPE_LABEL,
} from '../../../types/permissionScope.js';

const SCOPE_OPTIONS = Object.values(PERMISSION_SCOPE).map((value) => ({
  value,
  label: PERMISSION_SCOPE_LABEL[value],
}));

export function GrantPermissionForm({
  beneficiaries,
  beneficiariesError,
  form,
  errors,
  message,
  minEndDate,
  busy,
  onChange,
  onSubmit,
}) {
  const options = beneficiaries.map(({ id, email }) => ({
    value: id,
    label: email,
  }));

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="otorgar-titulo"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] md:p-[var(--space-5)]"
    >
      <h2
        id="otorgar-titulo"
        className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]"
      >
        Nuevo permiso
      </h2>

      <SelectField
        id="permiso-beneficiario"
        label="Administrativo"
        required
        options={options}
        value={form.beneficiaryId}
        error={errors.beneficiaryId || beneficiariesError}
        onChange={(event) => onChange('beneficiaryId', event.target.value)}
      />

      <SelectField
        id="permiso-alcance"
        label="Alcance"
        required
        options={SCOPE_OPTIONS}
        value={form.scope}
        error={errors.scope}
        onChange={(event) => onChange('scope', event.target.value)}
      />

      <TextField
        id="permiso-fin"
        type="date"
        label="Vigente hasta (opcional)"
        min={minEndDate}
        value={form.endDate}
        error={errors.endDate}
        onChange={(event) => onChange('endDate', event.target.value)}
      />

      {message && (
        <p
          role="alert"
          className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]"
        >
          {message}
        </p>
      )}

      <Button type="submit" loading={busy} className="self-start">
        Otorgar permiso
      </Button>
    </form>
  );
}
