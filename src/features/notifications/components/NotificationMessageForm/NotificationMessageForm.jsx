import { useState } from 'react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { Checkbox } from '@/shared/components/ui/Checkbox/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import {
  contentLength,
  validateMessageForm,
} from '../../services/notificationMessages.js';
import {
  CONTENT_HELP_TEXT,
  DELIVERY_MOMENTS,
  MAX_CONTENT_LENGTH,
  MESSAGE_TYPES,
} from '../../types/notificationMessages.js';
import { MessageErrorAlert } from '../MessageErrorAlert/index.js';

const EMPTY = Object.freeze({ type: '', content: '', moments: [] });

export function NotificationMessageForm({
  initialValues,
  saving = false,
  error = null,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    ...initialValues,
    reason: '',
  }));
  const [errors, setErrors] = useState({});
  const change = (field, value) =>
    setValues((current) => ({ ...current, [field]: value }));

  const toggleMoment = (moment) =>
    change(
      'moments',
      values.moments.includes(moment)
        ? values.moments.filter((current) => current !== moment)
        : [...values.moments, moment],
    );

  const submit = (event) => {
    event.preventDefault();
    const found = validateMessageForm(values);

    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(values);
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-labelledby="formulario-mensaje"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]"
    >
      <h2
        id="formulario-mensaje"
        className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        {initialValues ? 'Editar mensaje' : 'Nuevo mensaje'}
      </h2>

      <SelectField
        id="tipo-mensaje"
        label="Tipo"
        required
        options={MESSAGE_TYPES}
        value={values.type}
        error={errors.type}
        onChange={(event) => change('type', event.target.value)}
      />

      <div className="flex flex-col gap-[6px]">
        <label
          htmlFor="contenido-mensaje"
          className="text-[13px] font-bold text-[var(--text-primary)]"
        >
          Mensaje
        </label>
        <textarea
          id="contenido-mensaje"
          rows={3}
          required
          value={values.content}
          aria-invalid={Boolean(errors.content)}
          aria-describedby={`ayuda-mensaje contador-mensaje${errors.content ? ' error-mensaje' : ''}`}
          onChange={(event) => change('content', event.target.value)}
          className="w-full rounded-[var(--radius-md)] border-[1.5px] border-[var(--surface-border)] bg-[var(--surface-card)] px-[13px] py-[10px] text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-400)] focus:outline-none"
        />
        <p
          id="ayuda-mensaje"
          className="m-0 text-[11px] text-[var(--text-muted)]"
        >
          {CONTENT_HELP_TEXT}
        </p>
        <p
          id="contador-mensaje"
          className="m-0 text-right text-[11px] text-[var(--text-muted)]"
        >
          {contentLength(values.content)}/{MAX_CONTENT_LENGTH}
        </p>
        {errors.content && (
          <p
            id="error-mensaje"
            role="alert"
            className="m-0 text-[11px] font-semibold text-[var(--danger-text)]"
          >
            {errors.content}
          </p>
        )}
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="text-[13px] font-bold text-[var(--text-primary)]">
          Momentos de entrega
        </legend>
        <p className="m-0 text-[11px] text-[var(--text-muted)]">
          Para activar el mensaje se necesita al menos uno.
        </p>
        <div className="grid grid-cols-2 gap-[var(--space-1)]">
          {DELIVERY_MOMENTS.map(({ value, label }) => (
            <Checkbox
              key={value}
              id={`momento-${value}`}
              checked={values.moments.includes(value)}
              onChange={() => toggleMoment(value)}
            >
              {label}
            </Checkbox>
          ))}
        </div>
      </fieldset>

      <TextField
        id="justificacion-cambio"
        label="Justificación del cambio (opcional)"
        value={values.reason}
        onChange={(event) => change('reason', event.target.value)}
      />

      <MessageErrorAlert error={error} />

      <div className="flex flex-wrap justify-end gap-[var(--space-2)]">
        <Button variant="secondary" disabled={saving} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving} loadingText="Guardando...">
          Guardar
        </Button>
      </div>
    </form>
  );
}
