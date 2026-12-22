import { Bell, BellOff } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';

import { useNotificationPreference } from '../../hooks/useNotificationPreference.js';
import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../../types/notificationPreferenceText.js';

// Solo pinta: el estado lo decide useNotificationPreference. `warnOnDisable`
// lo pasa la pantalla del estudiante; el equipo apaga sin advertencia.
export function NotificationPreferenceSwitch({
  warnOnDisable = false,
  isTeam = false,
}) {
  const {
    enabled,
    isLoading,
    loadError,
    isSaving,
    saveError,
    notice,
    confirmOpen,
    toggle,
    confirmDisable,
    cancelDisable,
    retryLoad,
  } = useNotificationPreference({ warnOnDisable });

  const Icon = enabled === false ? BellOff : Bell;

  return (
    <section
      aria-labelledby="preferencia-notificaciones-titulo"
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)]"
    >
      <div className="flex items-start gap-[var(--space-3)]">
        <Icon
          className="mt-[2px] shrink-0 text-[var(--brand-600)]"
          size={22}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-1)]">
          <h2
            id="preferencia-notificaciones-titulo"
            className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]"
          >
            {TEXT.title}
          </h2>

          <p
            id="preferencia-notificaciones-ayuda"
            className="m-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]"
          >
            {isTeam ? TEXT.teamDescription : TEXT.description}
          </p>
        </div>

        {enabled !== null && (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-labelledby="preferencia-notificaciones-titulo"
            aria-describedby="preferencia-notificaciones-ayuda"
            disabled={isSaving}
            onClick={toggle}
            className={`relative mt-[2px] h-[28px] w-[48px] shrink-0 cursor-pointer rounded-[var(--radius-full)] border-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-60 ${
              enabled ? 'bg-[var(--brand-600)]' : 'bg-[var(--neutral-400)]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-[3px] h-[22px] w-[22px] rounded-[var(--radius-full)] bg-[var(--text-inverse)] shadow-[var(--shadow-sm)] transition-[left] ${
                enabled ? 'left-[23px]' : 'left-[3px]'
              }`}
            />
          </button>
        )}
      </div>

      {/* El color solo no comunica el estado: va también escrito. */}
      {enabled !== null && (
        <p className="m-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
          {isSaving ? TEXT.saving : enabled ? TEXT.on : TEXT.off}
        </p>
      )}

      {isLoading && (
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
        >
          {TEXT.loading}
        </p>
      )}

      {loadError && <ApiErrorMessage error={loadError} onRetry={retryLoad} />}

      {saveError && <ApiErrorMessage error={saveError} variant="inline" />}

      {notice && !saveError && (
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--success-text)]"
        >
          {notice}
        </p>
      )}

      <ConfirmationDialog
        open={confirmOpen}
        title={TEXT.confirm.title}
        description={TEXT.confirm.description}
        confirmText={TEXT.confirm.accept}
        cancelText={TEXT.confirm.cancel}
        loading={isSaving}
        onConfirm={confirmDisable}
        onCancel={cancelDisable}
      />
    </section>
  );
}
