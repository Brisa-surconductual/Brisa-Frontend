import { AlertCircle, ShieldAlert } from 'lucide-react';

import { TEXTO_DIARIO, UMBRAL_ADVERTENCIA } from '../../../types/diario.js';

const ID = 'diario-texto';

// Neutro: el diario es personal, pero no se promete acceso exclusivo
// (RF-48 y RF-52 permiten accesos administrativos autorizados y auditados).
const PLACEHOLDER = 'Escribe con tus palabras qué pasó y cómo te sentiste…';

// RF-45: el aviso hablado cambia por umbral, no por tecla.
function avisoDeContador(palabras, limite, pegadoRechazado) {
  if (pegadoRechazado) {
    return `No se agregó el texto: superaría el límite de ${limite} palabras.`;
  }
  if (palabras >= limite) return `Llegaste al límite de ${limite} palabras.`;
  if (palabras >= UMBRAL_ADVERTENCIA) return 'Te estás acercando al límite.';

  return '';
}

export function EntryTextArea({
  texto,
  palabras,
  limite,
  pegadoRechazado,
  error,
  onChange,
}) {
  const enLimite = limite > 0 && palabras >= limite;
  const enAdvertencia = palabras >= UMBRAL_ADVERTENCIA;
  const colorContador = enLimite
    ? 'text-[var(--danger-text)]'
    : enAdvertencia
      ? 'text-[var(--warning-text)]'
      : 'text-[var(--text-muted)]';
  const progreso = limite > 0 ? Math.min(100, (palabras / limite) * 100) : 0;
  const colorBarra = enLimite
    ? 'bg-[var(--danger)]'
    : enAdvertencia
      ? 'bg-[var(--warning)]'
      : 'bg-[var(--brand-500)]';

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <label
        htmlFor={ID}
        className="text-[length:var(--font-size-md)] font-semibold text-[var(--text-primary)]"
      >
        Cuéntanos qué pasó
      </label>

      {/* RF-52: siempre visible junto al campo, no solo tras un error. El
          lector de pantalla la anuncia al enfocar el texto (aria-describedby). */}
      <p
        id={`${ID}-privacidad`}
        className="m-0 flex items-start gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--info-border)] bg-[var(--info-bg)] px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--info-text)]"
      >
        <ShieldAlert
          size={18}
          strokeWidth={1.75}
          aria-hidden="true"
          className="mt-px shrink-0"
        />
        <span className="text-pretty">{TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD}</span>
      </p>

      <textarea
        id={ID}
        value={texto}
        onChange={(evento) => onChange(evento.target.value)}
        rows={6}
        placeholder={PLACEHOLDER}
        aria-invalid={Boolean(error)}
        aria-describedby={`${ID}-privacidad ${ID}-contador${error ? ` ${ID}-error` : ''}`}
        className="min-h-[144px] w-full resize-y rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-3)] text-[length:var(--font-size-base)] text-[var(--text-primary)] aria-[invalid=true]:border-[var(--danger-border)] focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)]"
      />

      <div className="flex items-center gap-[var(--space-3)]">
        <div
          aria-hidden="true"
          className="h-[6px] flex-1 overflow-hidden rounded-[var(--radius-full)] bg-[var(--surface-border)]"
        >
          <div
            className={`h-full ${colorBarra}`}
            style={{ width: `${progreso}%` }}
          />
        </div>

        <span
          id={`${ID}-contador`}
          className={`text-[length:var(--font-size-sm)] font-semibold tabular-nums ${colorContador}`}
        >
          {palabras} / {limite} palabras
        </span>
      </div>

      <p
        role="status"
        className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)] empty:sr-only"
      >
        {avisoDeContador(palabras, limite, pegadoRechazado)}
      </p>

      {error && (
        <p
          id={`${ID}-error`}
          role="alert"
          className="m-0 flex items-start gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--danger-text)]"
        >
          <AlertCircle
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="mt-px shrink-0"
          />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
