import { NotificationPreferenceSwitch } from '../../components/NotificationPreferenceSwitch/index.js';
import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../../types/notificationPreferenceText.js';

// RF-96: pantalla del estudiante. Solo compone: el estado vive en el hook del
// interruptor. Desactivar le pide confirmación con el aviso de psicología.
export function NotificationPreferencePage() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-[var(--space-4)]">
      <h1 className="m-0 text-[length:var(--font-size-xl)] font-extrabold text-[var(--text-primary)]">
        {TEXT.pageTitle}
      </h1>

      <NotificationPreferenceSwitch warnOnDisable />
    </div>
  );
}
