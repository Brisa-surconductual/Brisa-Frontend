import {
  HISTORY_INDICATOR,
  HISTORY_RANGE,
  HISTORY_RANGE_TEXT,
  HISTORY_TEXT as T,
  INDICATOR_INFO,
} from '../../../types/indicatorHistory.js';

const INDICATOR_OPTIONS = Object.freeze(
  Object.values(HISTORY_INDICATOR).map((value) =>
    Object.freeze({ value, label: INDICATOR_INFO[value].label }),
  ),
);

const RANGE_OPTIONS = Object.freeze(
  Object.values(HISTORY_RANGE).map((value) =>
    Object.freeze({ value, label: HISTORY_RANGE_TEXT[value] }),
  ),
);

/*
 * Grupo de opciones nativo (radio): las flechas del teclado cambian la
 * opción y el lector de pantalla anuncia la leyenda. Las píldoras se
 * acomodan en varias filas a 360 px.
 */
function OptionGroup({ name, legend, options, value, onChange }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-[var(--space-2)] border-0 p-0">
      <legend className="mb-[var(--space-2)] p-0 text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
        {legend}
      </legend>

      <div className="flex flex-wrap gap-[var(--space-2)]">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="inline-flex min-h-[44px] items-center rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:text-[var(--text-primary)] peer-checked:border-[var(--brand-500)] peer-checked:bg-[var(--brand-50)] peer-checked:font-bold peer-checked:text-[var(--brand-700)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--brand-600)]">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function HistoryFilters({ indicator, range, onIndicator, onRange }) {
  return (
    <div className="flex flex-col gap-[var(--space-4)]">
      <OptionGroup
        name="historico-indicador"
        legend={T.indicatorLegend}
        options={INDICATOR_OPTIONS}
        value={indicator}
        onChange={onIndicator}
      />
      <OptionGroup
        name="historico-rango"
        legend={T.rangeLegend}
        options={RANGE_OPTIONS}
        value={range}
        onChange={onRange}
      />
    </div>
  );
}
