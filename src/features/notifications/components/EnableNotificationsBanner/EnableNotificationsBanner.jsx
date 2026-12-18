import { Bell, BellOff } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { NOTIFICATIONS_BANNER_TEXT } from '../../types/notificationsBannerText.js';
import { PUSH_STATUS } from '../../types/pushStatus.js';

const TEXT = NOTIFICATIONS_BANNER_TEXT;

const SHOWN_STATUSES = new Set([
  PUSH_STATUS.INACTIVE,
  PUSH_STATUS.ACTIVATING,
  PUSH_STATUS.ERROR,
  PUSH_STATUS.BLOCKED,
  PUSH_STATUS.NEEDS_INSTALL,
]);

function getContent({ status, ios, errorCode, isTeam }) {
  switch (status) {
    case PUSH_STATUS.BLOCKED:
      return {
        Icon: BellOff,
        title: TEXT.blocked.title,
        body: ios ? TEXT.blocked.ios : TEXT.blocked.browser,
        primary: null,
        dismissLabel: TEXT.blocked.understood,
      };
    case PUSH_STATUS.NEEDS_INSTALL:
      return {
        Icon: BellOff,
        title: TEXT.needsInstall.title,
        body: TEXT.needsInstall.body,
        primary: null,
        dismissLabel: TEXT.needsInstall.understood,
      };
    case PUSH_STATUS.ERROR:
      return {
        Icon: BellOff,
        title: TEXT.error.title,
        body:
          errorCode === API_ERROR_CLIENTE.SIN_CONEXION
            ? TEXT.error.offline
            : TEXT.error.generic,
        primary: TEXT.error.retry,
        dismissLabel: null,
      };
    default: {
      const invite = isTeam ? TEXT.inactiveTeam : TEXT.inactive;

      return {
        Icon: Bell,
        title: invite.title,
        body: invite.body,
        primary: invite.action,
        dismissLabel: invite.later,
      };
    }
  }
}

// Solo pinta: el estado lo decide usePushNotifications. El permiso del
// navegador solo se pide cuando la persona toca el botón principal.
export function EnableNotificationsBanner({
  status,
  dismissed = false,
  ios = false,
  errorCode = null,
  isTeam = false,
  onActivate,
  onDismiss,
}) {
  if (!SHOWN_STATUSES.has(status)) return null;

  // Un error o una activación en curso no se ocultan con «Ahora no».
  const forced =
    status === PUSH_STATUS.ACTIVATING || status === PUSH_STATUS.ERROR;

  if (dismissed && !forced) return null;

  const { Icon, title, body, primary, dismissLabel } = getContent({
    status,
    ios,
    errorCode,
    isTeam,
  });
  const activating = status === PUSH_STATUS.ACTIVATING;

  return (
    <section
      aria-labelledby="notificaciones-titulo"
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
            id="notificaciones-titulo"
            className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]"
          >
            {title}
          </h2>

          <p
            role={status === PUSH_STATUS.ERROR ? 'alert' : undefined}
            className="m-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]"
          >
            {body}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-[var(--space-2)]">
        {dismissLabel && !activating && (
          <Button variant="ghost" size="small" onClick={onDismiss}>
            {dismissLabel}
          </Button>
        )}

        {primary && (
          <Button
            size="small"
            loading={activating}
            loadingText={TEXT.activating}
            onClick={onActivate}
          >
            {primary}
          </Button>
        )}
      </div>
    </section>
  );
}
