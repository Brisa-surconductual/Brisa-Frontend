import { useState } from 'react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { validateSetting } from '../../services/notificationSettings.js';
import { MessageErrorAlert } from '../MessageErrorAlert/index.js';

/*
 * Un ajuste con su propio «Guardar». Conserva lo escrito si el guardado
 * falla; se reinicia solo cuando cambia el valor vigente (vía `key`).
 */
export function SettingCard({
  type,
  title,
  description,
  value,
  saving,
  error,
  notice,
  onSave,
  children,
}) {
  const [draft, setDraft] = useState(value);
  const [reason, setReason] = useState('');
  const [invalid, setInvalid] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const found = validateSetting(type, draft);

    setInvalid(found);
    if (!found) onSave(type, draft, reason);
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-labelledby={`ajuste-${type}`}
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]"
    >
      <h2
        id={`ajuste-${type}`}
        className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        {title}
      </h2>
      <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
        {description}
      </p>

      {children(draft, setDraft)}

      <TextField
        id={`motivo-${type}`}
        label="Justificación del cambio (opcional)"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />

      {invalid && (
        <p
          role="alert"
          className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]"
        >
          {invalid}
        </p>
      )}
      <MessageErrorAlert error={error} />
      {/* Lo anuncia la región fija del panel; aquí solo se ve. */}
      {notice && (
        <p className="m-0 text-right font-bold text-[var(--brand-600)]">
          {notice}
        </p>
      )}

      <Button
        type="submit"
        loading={saving}
        loadingText="Guardando..."
        className="self-end"
      >
        Guardar
      </Button>
    </form>
  );
}
