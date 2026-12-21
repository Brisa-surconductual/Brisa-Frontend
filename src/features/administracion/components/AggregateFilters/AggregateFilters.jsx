import { Filter, X } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';

import {
  ALL_OPTION,
  EVOLUTION_SCOPE,
  THERAPY_MODALITY,
  THERAPY_MODALITY_LABEL,
} from '../../types/aggregateFilters.js';

const MODALITY_OPTIONS = Object.freeze(
  Object.values(THERAPY_MODALITY).map((value) =>
    Object.freeze({ value, label: THERAPY_MODALITY_LABEL[value] }),
  ),
);

const SCOPE_OPTIONS = Object.freeze([
  Object.freeze({
    value: EVOLUTION_SCOPE.LATEST,
    label: 'Solo la última unidad transcurrida',
  }),
]);

/*
 * Filtros de las vistas agregadas de cohorte que el backend admite
 * (RF-135): modalidad terapéutica y, según la vista, unidad temporal del
 * cronograma (RF-132) o alcance de unidades transcurridas (RF-141). La
 * selección se envía al servidor; aquí no se filtra ningún dato. El rango
 * de fechas no se ofrece: su implementación sigue pendiente en el backend.
 */
export function AggregateFilters({
  idPrefix,
  modality,
  onModalityChange,
  unitOptions,
  unitId,
  onUnitChange,
  scope,
  onScopeChange,
  onClear,
}) {
  const showsUnit = typeof onUnitChange === 'function';
  const showsScope = typeof onScopeChange === 'function';
  const isFiltered =
    modality !== ALL_OPTION ||
    (showsUnit && unitId !== ALL_OPTION) ||
    (showsScope && scope === EVOLUTION_SCOPE.LATEST);

  return (
    <section
      aria-labelledby={`${idPrefix}-filtros`}
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]"
    >
      <h2
        id={`${idPrefix}-filtros`}
        className="m-0 inline-flex items-center gap-[var(--space-2)] text-[length:var(--font-size-sm)] font-extrabold text-[var(--text-primary)]"
      >
        <Filter size={16} strokeWidth={1.8} aria-hidden="true" />
        Filtros de la consulta
      </h2>

      <div className="grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
        <SelectField
          id={`${idPrefix}-modalidad`}
          label="Modalidad terapéutica"
          placeholder="Todas las modalidades"
          options={MODALITY_OPTIONS}
          value={modality}
          onChange={(event) => onModalityChange(event.target.value)}
        />

        {showsUnit && (
          <SelectField
            id={`${idPrefix}-unidad`}
            label="Unidad temporal"
            placeholder="Estado actual de la cohorte"
            options={(unitOptions ?? []).map(({ id, label, position }) => ({
              value: id,
              label: `${position}. ${label}`,
            }))}
            value={unitId}
            disabled={!unitOptions || unitOptions.length === 0}
            hint={
              unitOptions
                ? 'Solo las unidades ya cerradas tienen indicadores consolidados.'
                : 'El catálogo de unidades del cronograma no está disponible.'
            }
            onChange={(event) => onUnitChange(event.target.value)}
          />
        )}

        {showsScope && (
          <SelectField
            id={`${idPrefix}-alcance`}
            label="Unidades consultadas"
            placeholder="Todas las unidades transcurridas"
            options={SCOPE_OPTIONS}
            value={scope === EVOLUTION_SCOPE.LATEST ? scope : ALL_OPTION}
            onChange={(event) => onScopeChange(event.target.value)}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[var(--space-2)]">
        <p className="m-0 text-[length:var(--font-size-xs)] leading-[var(--line-height-normal)] text-[var(--text-muted)]">
          El filtro por rango de fechas aún no está disponible.
        </p>
        {isFiltered && (
          <Button variant="secondary" size="small" onClick={onClear}>
            <X size={14} strokeWidth={2} aria-hidden="true" />
            Quitar filtros
          </Button>
        )}
      </div>
    </section>
  );
}
