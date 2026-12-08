import { Filter, RotateCcw } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

/*
 * Filtros de la consulta del diario (RF-48). Solo presenta: escribir
 * actualiza el borrador y nunca consulta; la consulta (auditada) se pide
 * con «Aplicar filtros» o «Limpiar filtros».
 *
 * Estado emocional: el único catálogo del backend
 * (GET /diario/catalogos/estados-emocionales) es del rol ESTUDIANTE y no
 * existe uno administrativo. Por eso se escribe el código, sin lista
 * inventada ni deducida de la página actual.
 */
export function ParticipantDiaryFilters({ draft, errors, disabled, onChange, onApply, onClear }) {
  const change = (field) => (event) => onChange(field, event.target.value);

  function submit(event) {
    event.preventDefault();
    onApply();
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="diario-filtros-titulo"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] md:p-[var(--space-5)] [html[data-theme=dark]_&]:scheme-dark"
    >
      <h2
        id="diario-filtros-titulo"
        className="m-0 inline-flex items-center gap-[var(--space-2)] text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]"
      >
        <Filter size={18} strokeWidth={1.8} aria-hidden="true" />
        Filtros
      </h2>

      <div className="grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2 lg:grid-cols-3">
        <TextField
          id="diario-fecha-inicio"
          type="date"
          label="Desde"
          value={draft.startDate}
          error={errors.startDate ?? ''}
          hint="Día de Colombia, incluido."
          onChange={change('startDate')}
        />
        <TextField
          id="diario-fecha-fin"
          type="date"
          label="Hasta"
          value={draft.endDate}
          error={errors.endDate ?? ''}
          hint="Día de Colombia, incluido."
          onChange={change('endDate')}
        />
        <TextField
          id="diario-codigo-estado"
          type="text"
          label="Código del estado emocional"
          value={draft.emotionCode}
          error={errors.emotionCode ?? ''}
          hint="Opcional. Escribe el código exacto del catálogo (por ejemplo, ANSIOSO): no hay un listado de estados disponible para el rol administrativo."
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          onChange={change('emotionCode')}
        />
      </div>

      <div className="flex flex-col gap-[var(--space-2)] sm:flex-row">
        <Button type="submit" disabled={disabled}>
          <Filter size={16} strokeWidth={2} aria-hidden="true" />
          Aplicar filtros
        </Button>
        <Button variant="secondary" onClick={onClear} disabled={disabled}>
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          Limpiar filtros
        </Button>
      </div>
    </form>
  );
}
