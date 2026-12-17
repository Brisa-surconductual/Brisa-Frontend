import { Button } from '@/shared/components/ui/Button/index.js';

import { MessageErrorAlert } from '../MessageErrorAlert/index.js';

export function RestrictedTermsEditor({
  value,
  saving = false,
  error = null,
  affected = null,
  busyId = null,
  actionError = null,
  onChange,
  onSave,
  onEdit,
  onDeactivate,
}) {
  const submit = (event) => {
    event.preventDefault();
    onSave();
  };
  const count = affected?.length ?? 0;

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]"
    >
      <label
        htmlFor="terminos-restringidos"
        className="text-[13px] font-bold text-[var(--text-primary)]"
      >
        Un término o frase por línea
      </label>
      <textarea
        id="terminos-restringidos"
        rows={12}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[var(--radius-md)] border-[1.5px] border-[var(--surface-border)] bg-[var(--surface-card)] px-[13px] py-[10px] text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-400)] focus:outline-none"
      />
      <p className="m-0 text-[11px] text-[var(--text-muted)]">
        La lista se aplica a las activaciones y ediciones futuras. Los mensajes
        que ya están activos no se desactivan solos.
      </p>

      <MessageErrorAlert error={error} />

      {affected && (
        <div role="status" className="text-[length:var(--font-size-sm)]">
          <p className="m-0 font-bold text-[var(--text-primary)]">
            {count === 0
              ? 'Lista guardada. Ningún mensaje activo contiene estos términos.'
              : `Lista guardada. Revisa ${count} ${count === 1 ? 'mensaje activo' : 'mensajes activos'} que contienen términos de la lista:`}
          </p>
          <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0 pt-[var(--space-3)] text-[var(--text-secondary)]">
            {affected.map((message) => (
              <li key={message.id} className="flex flex-col gap-[var(--space-2)]">
                <p className="m-0 break-words">
                  {message.content} —{' '}
                  <strong>{message.terms.join(', ')}</strong>
                </p>
                <div className="flex flex-wrap gap-[var(--space-2)]">
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => onEdit(message)}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="small"
                    loading={busyId === message.id}
                    loadingText="Guardando..."
                    onClick={() => onDeactivate(message)}
                  >
                    Desactivar
                  </Button>
                </div>
                <MessageErrorAlert
                  error={
                    actionError?.id === message.id ? actionError.error : null
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button
        type="submit"
        loading={saving}
        loadingText="Guardando..."
        className="self-end"
      >
        Guardar lista
      </Button>
    </form>
  );
}
