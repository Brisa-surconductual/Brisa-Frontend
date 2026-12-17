import { TextField } from '@/shared/components/ui/TextField/index.js';

import { PROGRESS_CUT_FIELDS, parseDecimalText } from '../../services/thresholdSettings.js';
import {
  PROGRESS_LEVEL_LABEL,
  PROGRESS_LEVELS,
  PROGRESS_RANGE_MAX,
  PROGRESS_RANGE_MIN,
} from '../../types/thresholdSettings.js';

const boundText = (text) => {
  const parsed = parseDecimalText(text);
  return parsed.ok ? String(parsed.value) : '—';
};

/*
 * Cuatro niveles contiguos que cubren de 0 a 100. Se editan solo los
 * tres límites internos: el primer mínimo es 0, el último máximo 100 y
 * cada mínimo es el máximo del nivel anterior, así no hay huecos ni
 * solapamientos.
 */
export function ProgressRangesEditor({ idBase, item, disabled, onChange }) {
  const { draft, errors } = item;
  const bounds = [
    String(PROGRESS_RANGE_MIN),
    ...PROGRESS_CUT_FIELDS.map((field) => boundText(draft[field])),
    String(PROGRESS_RANGE_MAX),
  ];

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-[var(--space-3)] border-0 p-0">
      <legend className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
        Límites entre niveles
      </legend>

      <div className="grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-3">
        {PROGRESS_CUT_FIELDS.map((field, index) => (
          <TextField
            key={field}
            id={`${idBase}-${field}`}
            label={`Fin de ${PROGRESS_LEVEL_LABEL[PROGRESS_LEVELS[index]]}`}
            hint={`Inicio de ${PROGRESS_LEVEL_LABEL[PROGRESS_LEVELS[index + 1]]}.`}
            inputMode="decimal"
            autoComplete="off"
            value={draft[field] ?? ''}
            disabled={disabled}
            error={errors[field] ?? ''}
            onChange={(event) => onChange(field, event.target.value)}
          />
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[length:var(--font-size-sm)]">
          <caption className="pb-[var(--space-2)] text-left text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
            Rangos resultantes: cada nivel incluye su mínimo; el máximo solo se incluye en Completado.
          </caption>
          <thead>
            <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
              <th scope="col" className="py-[var(--space-1)] pr-[var(--space-3)] font-semibold">Nivel</th>
              <th scope="col" className="py-[var(--space-1)] pr-[var(--space-3)] font-semibold">Desde</th>
              <th scope="col" className="py-[var(--space-1)] font-semibold">Hasta</th>
            </tr>
          </thead>
          <tbody>
            {PROGRESS_LEVELS.map((level, index) => (
              <tr key={level} className="border-b border-[var(--surface-border)] last:border-b-0">
                <th scope="row" className="py-[var(--space-2)] pr-[var(--space-3)] font-semibold text-[var(--text-primary)]">
                  {PROGRESS_LEVEL_LABEL[level]}
                </th>
                <td className="py-[var(--space-2)] pr-[var(--space-3)] tabular-nums text-[var(--text-secondary)]">{bounds[index]}</td>
                <td className="py-[var(--space-2)] tabular-nums text-[var(--text-secondary)]">{bounds[index + 1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </fieldset>
  );
}
