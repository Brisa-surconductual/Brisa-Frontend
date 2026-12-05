import { AlertCircle } from 'lucide-react';

import { Checkbox } from '@/shared/components/ui/Checkbox/index.js';

import { ESCALA_DESEO } from '../../../types/diario.js';

const ID = 'diario-deseo';
const ESCALA_ID = `${ID}-escala`;

// RF-103: del 1 al 5, o «No estoy seguro» (que es distinto del estado
// emocional del mismo nombre, A-086). El check deshabilita la escala.
export function CravingScale({ nivel, noSeguro, error, onNivel, onNoSeguro }) {
  return (
    <div
      id={ID}
      tabIndex={-1}
      role="group"
      aria-labelledby={`${ID}-leyenda`}
      aria-describedby={error ? `${ID}-error` : undefined}
      className="flex flex-col gap-[var(--space-2)]"
    >
      <fieldset
        id={ESCALA_ID}
        disabled={noSeguro}
        className="m-0 min-w-0 border-0 p-0 disabled:opacity-50"
      >
        <legend
          id={`${ID}-leyenda`}
          className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-md)] font-semibold text-[var(--text-primary)]"
        >
          Nivel de deseo de consumo hoy
        </legend>

        <div className="grid grid-cols-5 gap-[var(--space-2)]">
          {ESCALA_DESEO.map((valor) => (
            <label key={valor} className="cursor-pointer">
              <input
                type="radio"
                name="nivel-deseo"
                value={valor}
                checked={nivel === valor}
                onChange={() => onNivel(valor)}
                className="peer sr-only"
              />
              <span className="flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--surface-border)] bg-[var(--surface-card)] font-semibold text-[var(--text-primary)] peer-checked:border-[var(--brand-500)] peer-checked:bg-[var(--brand-50)] peer-checked:text-[var(--brand-700)] peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--brand-500)]">
                {valor}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-[var(--space-1)] flex justify-between text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
          <span>1 · mínimo</span>
          <span>5 · máximo</span>
        </div>
      </fieldset>

      <Checkbox
        id={`${ID}-no-seguro`}
        checked={noSeguro}
        onChange={(evento) => onNoSeguro(evento.target.checked)}
        aria-controls={ESCALA_ID}
      >
        No estoy seguro
      </Checkbox>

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
