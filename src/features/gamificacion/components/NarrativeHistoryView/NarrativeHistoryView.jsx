import { useState } from 'react';
import { AlertTriangle, RefreshCw, ScrollText, ShieldX } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { Notice } from '@/shared/components/ui/Notice/index.js';
import { Pagination } from '@/shared/components/ui/Pagination/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { validateDateRange } from '../../services/narrativeHistory.js';
import { PARTICIPANT_EVENT_OPTIONS } from '../../types/narrativeHistory.js';

function HistoryFilters({ withType, onApply }) {
  const [filters, setFilters] = useState({ type: '', from: '', to: '' });
  const [error, setError] = useState('');
  const change = (field) => (event) =>
    setFilters((current) => ({ ...current, [field]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    const invalid = validateDateRange(filters);
    setError(invalid);
    if (!invalid) onApply(filters);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 items-end gap-[var(--space-3)] md:grid-cols-4">
      {withType && (
        <SelectField
          id="historial-tipo"
          label="Tipo de evento"
          placeholder="Todos"
          options={PARTICIPANT_EVENT_OPTIONS}
          value={filters.type}
          onChange={change('type')}
        />
      )}
      <TextField id="historial-desde" type="date" label="Desde" value={filters.from} onChange={change('from')} />
      <TextField id="historial-hasta" type="date" label="Hasta" value={filters.to} onChange={change('to')} error={error} />
      <Button type="submit" variant="secondary" className="min-h-[44px]">
        Aplicar filtros
      </Button>
    </form>
  );
}

function HistoryEntry({ entry }) {
  return (
    <article className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-4)] py-[var(--space-3)]">
      <div className="flex flex-wrap items-baseline justify-between gap-[var(--space-2)]">
        <h3 className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]">
          {entry.title}
        </h3>
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-muted)]">
          {entry.when ?? 'Fecha no disponible'}
        </p>
      </div>

      {(entry.resource || entry.changes.length > 0) && (
        <ul className="m-0 flex list-none flex-col gap-[var(--space-1)] p-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {entry.resource && <li>Referencia: {entry.resource}</li>}
          {entry.changes.map((item) => (
            <li key={item.label}>
              {`${item.label}: ${item.before ? `${item.before} → ` : ''}${item.after ?? 'sin valor'}`}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/*
 * Historial narrativo en solo lectura (RF-119). Solo presenta: el estado
 * lo entrega useNarrativeHistory y la autorización es del backend.
 */
export function NarrativeHistoryView({ history, withType = false }) {
  const { entries, total, isLoading, error, pageIndex, pageCount, range, apply, goTo, retry } = history;

  return (
    <div className="flex flex-col gap-[var(--space-4)]" aria-busy={isLoading}>
      <HistoryFilters withType={withType} onApply={apply} />

      {isLoading && (
        <p role="status" className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          Cargando el historial…
        </p>
      )}

      {error && (
        <Notice
          tone={error.retryable ? 'danger' : 'warning'}
          icon={error.retryable ? AlertTriangle : ShieldX}
          title={error.title}
          role="alert"
          action={
            error.retryable && (
              <Button variant="secondary" onClick={retry}>
                <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
                Reintentar
              </Button>
            )
          }
        >
          {error.message}
        </Notice>
      )}

      {!isLoading && !error && entries.length === 0 && (
        <Notice tone="neutral" icon={ScrollText} title="No hay cambios registrados" role="status">
          No hay registros para los filtros seleccionados.
        </Notice>
      )}

      {entries.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
          {entries.map((entry) => (
            <li key={entry.id}>
              <HistoryEntry entry={entry} />
            </li>
          ))}
        </ol>
      )}

      {entries.length > 0 && pageCount > 1 && (
        <Pagination
          label="Paginación del historial"
          unit={['cambio', 'cambios']}
          range={range}
          total={total}
          pageNumber={pageIndex + 1}
          pageCount={pageCount}
          canGoBack={pageIndex > 0}
          canGoForward={pageIndex + 1 < pageCount}
          onBack={() => goTo(pageIndex - 1)}
          onForward={() => goTo(pageIndex + 1)}
        />
      )}
    </div>
  );
}
