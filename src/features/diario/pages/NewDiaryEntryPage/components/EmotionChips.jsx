import { AlertCircle } from 'lucide-react';

const ID = 'diario-estado';

// RF-42: estados del catálogo vigente, en el orden y con la etiqueta del
// backend. Grupo de radios nativos: un solo estado.
export function EmotionChips({ estados, valor, error, onChange }) {
  return (
    <fieldset
      id={ID}
      tabIndex={-1}
      aria-describedby={error ? `${ID}-error` : undefined}
      className="m-0 flex min-w-0 flex-col gap-[var(--space-2)] border-0 p-0"
    >
      <legend className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-md)] font-semibold text-[var(--text-primary)]">
        ¿Cómo te sientes ahora mismo?
      </legend>

      <div className="flex flex-wrap gap-[var(--space-2)]">
        {estados.map(({ codigo, etiqueta }) => (
          <label key={codigo} className="cursor-pointer">
            <input
              type="radio"
              name="estado-emocional"
              value={codigo}
              checked={valor === codigo}
              onChange={() => onChange(codigo)}
              className="peer sr-only"
            />
            <span className="inline-flex min-h-[44px] items-center rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-semibold text-[var(--text-primary)] peer-checked:border-[var(--brand-500)] peer-checked:bg-[var(--brand-50)] peer-checked:text-[var(--brand-700)] peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--brand-500)]">
              {etiqueta}
            </span>
          </label>
        ))}
      </div>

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
    </fieldset>
  );
}
