import { usePushNotifications } from '../../hooks/usePushNotifications.js';
import { EnableNotificationsBanner } from '../EnableNotificationsBanner/index.js';

// Aviso conectado al estado real del dispositivo (lo usa el layout del
// estudiante). No pide el permiso por su cuenta: solo al tocar el botón.
export function PushNotificationsPrompt({ showBanner = true }) {
  const { status, dismissed, ios, errorCode, activate, dismiss } =
    usePushNotifications();

  if (!showBanner) return null;

  return (
    <div className="mb-[var(--space-5)]">
      <EnableNotificationsBanner
        status={status}
        dismissed={dismissed}
        ios={ios}
        errorCode={errorCode}
        onActivate={activate}
        onDismiss={dismiss}
      />
    </div>
  );
}
