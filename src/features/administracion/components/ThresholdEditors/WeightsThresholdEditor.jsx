import { TextField } from '@/shared/components/ui/TextField/index.js';

import { parseDecimalText, weightsBalance } from '../../services/thresholdSettings.js';
import { WEIGHT_LABEL } from '../../types/thresholdSettings.js';

// Suma exacta (decimal) de lo escrito y cuánto falta o sobra para 1.
function balanceText(draft, keys) {
  const parsed = keys.map((key) => parseDecimalText(draft[key]));

  if (!parsed.every((result) => result.ok)) {
    return { text: 'Completa todos los pesos con números válidos para calcular la suma.', exact: false };
  }

  const balance = weightsBalance(parsed.map((result) => result.value));
  if (balance.exact) return { text: `Suma actual: ${balance.sum}. Suma exacta: 1.`, exact: true };

  const difference = balance.over ? balance.missing.slice(1) : balance.missing;
  const direction = balance.over ? `Sobran ${difference}` : `Faltan ${difference}`;
  return { text: `Suma actual: ${balance.sum}. ${direction} para llegar a 1.`, exact: false };
}

/*
 * Pesos que deben ser mayores que 0 y sumar exactamente 1. No se
 * normalizan ni se redondean: se envía exactamente lo escrito.
 */
export function WeightsThresholdEditor({ idBase, item, disabled, onChange }) {
  const { parameter, draft, errors } = item;
  const balance = balanceText(draft, parameter.keys);

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-[var(--space-3)] border-0 p-0">
      <legend className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
        Nuevos pesos
      </legend>

      <div className="grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
        {parameter.keys.map((key) => (
          <TextField
            key={key}
            id={`${idBase}-${key}`}
            label={WEIGHT_LABEL[key] ?? key}
            inputMode="decimal"
            autoComplete="off"
            value={draft[key] ?? ''}
            disabled={disabled}
            error={errors[key] ?? ''}
            onChange={(event) => onChange(key, event.target.value)}
          />
        ))}
      </div>

      <p
        role="status"
        className={`m-0 rounded-[var(--radius-md)] border px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--font-size-sm)] font-semibold tabular-nums ${
          balance.exact
            ? 'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-text)]'
            : 'border-[var(--surface-border)] bg-[var(--surface-hover)] text-[var(--text-secondary)]'
        }`}
      >
        {balance.text}
      </p>

      {errors.form && (
        <p role="alert" className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]">
          {errors.form}
        </p>
      )}
    </fieldset>
  );
}
