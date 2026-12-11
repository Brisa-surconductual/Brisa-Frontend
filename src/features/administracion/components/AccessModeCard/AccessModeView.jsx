import { KeyRound, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';

import {
  ACCESS_MODE,
  ACCESS_MODE_DESCRIPTION,
  ACCESS_MODE_LABEL,
} from '../../types/accessMode.js';
import { formatAuditTimestamp } from '../../utils/formatAuditTimestamp.js';

const TITLE_ID = 'modalidad-acceso-titulo';
const SWITCH_LABEL_ID = 'modalidad-acceso-interruptor';

// Interruptor accesible: encendido = se exige permiso.
function PermissionSwitch({ checked, disabled, onToggle }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={SWITCH_LABEL_ID}
      disabled={disabled}
      onClick={onToggle}
      className="inline-flex h-[44px] w-[56px] shrink-0 items-center justify-center border-0 bg-transparent p-0 disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        className={`flex h-[28px] w-[52px] items-center rounded-[var(--radius-full)] border p-[3px] transition-colors duration-150 motion-reduce:transition-none ${
          checked
            ? 'justify-end border-[var(--brand-600)] bg-[var(--brand-500)]'
            : 'justify-start border-[var(--surface-border)] bg-[var(--surface-hover)]'
        }`}
        aria-hidden="true"
      >
        <span className="h-[20px] w-[20px] rounded-[var(--radius-full)] bg-[var(--neutral-0)] shadow-[var(--shadow-sm)]" />
      </span>
    </button>
  );
}

function CurrentMode({ accessMode, saving, onToggle }) {
  const { mode, updatedAt, updatedBy } = accessMode;
  const changedAt = updatedBy ? formatAuditTimestamp(updatedAt) : null;

  return (
    <>
      <div className="flex items-center justify-between gap-[var(--space-4)]">
        <div className="min-w-0">
          <p
            id={SWITCH_LABEL_ID}
            className="m-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]"
          >
            Exigir permiso individual
          </p>
          <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {saving ? 'Guardando…' : ACCESS_MODE_LABEL[mode]}
          </p>
        </div>
        <PermissionSwitch
          checked={mode === ACCESS_MODE.BY_PERMISSION}
          disabled={saving}
          onToggle={onToggle}
        />
      </div>

      <p className="m-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
        {ACCESS_MODE_DESCRIPTION[mode]}
      </p>

      {updatedBy && (
        <p className="m-0 text-[length:var(--font-size-xs)] [overflow-wrap:anywhere] text-[var(--text-muted)]">
          Último cambio: {updatedBy}
          {changedAt && `, ${changedAt}`}
        </p>
      )}
    </>
  );
}

export function AccessModeView({
  status,
  accessMode,
  loadError,
  saving = false,
  saveError = '',
  permissionsPath,
  onToggle,
  onRetry,
}) {
  return (
    <section
      aria-labelledby={TITLE_ID}
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] md:p-[var(--space-5)]"
    >
      <h2
        id={TITLE_ID}
        className="m-0 inline-flex items-center gap-[var(--space-2)] text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        <ShieldCheck size={20} strokeWidth={1.7} aria-hidden="true" />
        Acceso a información individual
      </h2>

      {status === 'loading' && (
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
        >
          Consultando la modalidad…
        </p>
      )}

      {status === 'error' && (
        <ApiErrorMessage error={loadError} onRetry={onRetry} />
      )}

      {status === 'ready' && (
        <CurrentMode
          accessMode={accessMode}
          saving={saving}
          onToggle={onToggle}
        />
      )}

      {saveError && (
        <p
          role="alert"
          className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]"
        >
          {saveError}
        </p>
      )}

      <Link
        to={permissionsPath}
        className="inline-flex min-h-[44px] items-center gap-[var(--space-2)] self-start text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)]"
      >
        <KeyRound size={18} strokeWidth={1.7} aria-hidden="true" />
        Gestionar permisos individuales
      </Link>
    </section>
  );
}
