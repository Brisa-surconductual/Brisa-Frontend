import { useId } from 'react';
import { AlertCircle, Check, Monitor, Moon, Sun } from 'lucide-react';

import { PREFERENCIA_TEMA } from '@/app/theme/themeConstants.js';

// Textos literales de RF-163.
const OPCIONES = Object.freeze([
  { valor: PREFERENCIA_TEMA.CLARO, texto: 'Claro', icon: Sun },
  { valor: PREFERENCIA_TEMA.OSCURO, texto: 'Oscuro', icon: Moon },
  {
    valor: PREFERENCIA_TEMA.SISTEMA,
    texto: 'Predeterminado del sistema',
    icon: Monitor,
  },
]);

const TEXTO_ERROR_GUARDAR = 'No fue posible guardar tu preferencia de tema.';

export function ThemeSelector({ value, onChange, errorGuardado = false }) {
  const name = useId();

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <fieldset className="m-0 flex flex-col gap-[var(--space-2)] border-0 p-0">
        <legend className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
          Tema
        </legend>

        {OPCIONES.map(({ valor, texto, icon: Icon }) => (
          <label
            key={valor}
            className="flex min-h-[44px] cursor-pointer items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--text-primary)] has-[:checked]:border-[var(--brand-500)] has-[:checked]:font-extrabold has-[:focus-visible]:shadow-[var(--focus-ring)]"
          >
            <input
              type="radio"
              name={name}
              value={valor}
              checked={value === valor}
              onChange={() => onChange(valor)}
              className="peer size-[var(--space-4)] shrink-0 accent-[var(--brand-600)]"
            />
            <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
            <span className="min-w-0 flex-1">{texto}</span>
            <Check
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className="invisible shrink-0 peer-checked:visible"
            />
          </label>
        ))}
      </fieldset>

      {/* La región existe siempre para que el aviso se anuncie. Es la única
          región viva: no se usa ApiErrorMessage porque trae su aria-live
          y el aviso se leería dos veces. */}
      <div role="status">
        {errorGuardado && (
          <p className="m-0 flex items-start gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--danger-text)]">
            <AlertCircle
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
              className="mt-px shrink-0"
            />
            <span className="text-pretty">{TEXTO_ERROR_GUARDAR}</span>
          </p>
        )}
      </div>
    </div>
  );
}
