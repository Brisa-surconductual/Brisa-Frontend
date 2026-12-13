import { Button } from '@/shared/components/ui/Button/index.js';

import {
  DELIVERY_MOMENTS,
  MESSAGE_STATE,
  MESSAGE_TYPES,
} from '../../types/notificationMessages.js';
import { MessageErrorAlert } from '../MessageErrorAlert/index.js';

const labelOf = (options, value) =>
  options.find((option) => option.value === value)?.label ?? value;

export function NotificationMessageCard({
  message,
  busy = false,
  error = null,
  onEdit,
  onActivate,
  onDeactivate,
}) {
  const isActive = message.state === MESSAGE_STATE.ACTIVE;
  const moments = message.moments.length
    ? message.moments
        .map((moment) => labelOf(DELIVERY_MOMENTS, moment))
        .join(', ')
    : 'sin momento';

  return (
    <li className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]">
      <p className="m-0 font-bold break-words text-[var(--text-primary)]">
        {message.content}
      </p>

      <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
        {labelOf(MESSAGE_TYPES, message.type)} · {moments} ·{' '}
        <strong
          className={
            isActive ? 'text-[var(--brand-600)]' : 'text-[var(--text-muted)]'
          }
        >
          {isActive ? 'Activo' : 'Inactivo'}
        </strong>
      </p>

      <MessageErrorAlert error={error} />

      <div className="flex flex-wrap justify-end gap-[var(--space-2)]">
        <Button variant="secondary" disabled={busy} onClick={onEdit}>
          Editar
        </Button>
        <Button
          variant={isActive ? 'ghost' : 'primary'}
          loading={busy}
          loadingText="Guardando..."
          onClick={isActive ? onDeactivate : onActivate}
        >
          {isActive ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    </li>
  );
}
