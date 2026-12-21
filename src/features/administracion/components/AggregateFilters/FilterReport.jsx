import { AlertTriangle, Filter } from 'lucide-react';

import {
  AGGREGATE_FILTER_FIELD_LABEL,
  THERAPY_MODALITY_LABEL,
} from '../../types/aggregateFilters.js';
import { CohortNotice } from '../CohortNotice/index.js';

function appliedText(field, value, unitLabel) {
  if (field === 'modalidad_terapeutica') {
    return THERAPY_MODALITY_LABEL[value] ?? value;
  }
  if (field === 'id_unidad_temporal') {
    return unitLabel?.(value) ?? 'Unidad del cronograma';
  }
  if (field === 'incluir_historicas') {
    return value
      ? 'Todas las unidades transcurridas'
      : 'Solo la última unidad transcurrida';
  }
  return value;
}

const fieldList = (fields) =>
  fields.map((field) => AGGREGATE_FILTER_FIELD_LABEL[field] ?? field).join(', ');

/*
 * Lo que el servidor informa sobre los filtros de la respuesta (RF-135):
 * solo se muestran como aplicados los de `filtros_aplicados`. Los
 * omitidos se advierten con la `advertencia` del backend, y los pedidos
 * que el servidor no confirma se señalan para no presentarlos como
 * aplicados.
 */
export function FilterReport({ report, unconfirmed = [], unitLabel }) {
  const applied = Object.entries(report?.applied ?? {});
  const omitted = report?.omitted ?? [];

  if (applied.length === 0 && omitted.length === 0 && unconfirmed.length === 0)
    return null;

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      {applied.length > 0 && (
        <div className="flex flex-wrap items-center gap-[var(--space-2)]">
          <span className="inline-flex items-center gap-[var(--space-1)] text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--text-muted)] uppercase">
            <Filter size={14} strokeWidth={1.8} aria-hidden="true" />
            Filtros aplicados
          </span>
          {applied.map(([field, value]) => (
            <span
              key={field}
              className="rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-3)] py-[2px] text-[length:var(--font-size-xs)] font-semibold text-[var(--text-secondary)]"
            >
              {AGGREGATE_FILTER_FIELD_LABEL[field]}:{' '}
              {appliedText(field, value, unitLabel)}
            </span>
          ))}
        </div>
      )}

      {omitted.length > 0 && (
        <CohortNotice
          tone="warning"
          icon={AlertTriangle}
          title="Filtros no aplicados"
          role="status"
        >
          {report.warning ??
            `El servidor no aplicó estos filtros: ${fieldList(omitted)}.`}
        </CohortNotice>
      )}

      {unconfirmed.length > 0 && (
        <CohortNotice
          tone="warning"
          icon={AlertTriangle}
          title="Filtros sin confirmar"
          role="status"
        >
          {`El servidor no confirmó haber aplicado: ${fieldList(unconfirmed)}. Los indicadores se muestran tal como los entregó.`}
        </CohortNotice>
      )}
    </div>
  );
}
