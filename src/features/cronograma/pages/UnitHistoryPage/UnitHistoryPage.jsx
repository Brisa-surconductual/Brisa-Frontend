import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, AlertTriangle } from 'lucide-react';

import { BackButton } from '../../components/BackButton/index.js';
import { PanelNotice } from '../../components/PanelNotice/index.js';
import { SchedulePageHeader } from '../../components/SchedulePageHeader/index.js';
import { useUnitHistorySelection } from './hooks/useUnitHistorySelection.js';

export function UnitHistoryPage() {
  const { scheduleId, unitId } = useParams();
  const navigate = useNavigate();
  const detailPath = `/app/administrativo/cronograma/${encodeURIComponent(scheduleId)}/unidades/${encodeURIComponent(unitId)}`;
  const { loading, unit, error } = useUnitHistorySelection(scheduleId, unitId);

  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <BackButton onClick={() => navigate(detailPath)}>Volver a la unidad temporal</BackButton>
      <SchedulePageHeader eyebrow="Unidad temporal" title="Escribir historia" />

      {loading ? (
        <p role="status" className="text-[var(--text-secondary)]">Cargando la unidad seleccionada...</p>
      ) : error || !unit || unit.tiene_historia !== true ? (
        <PanelNotice tone="danger" icon={AlertTriangle} role="alert" title="Historia no disponible">
          {error || (unit ? 'La unidad seleccionada no está marcada para tener historia.' : 'La unidad seleccionada no pertenece a este cronograma o ya no existe.')}
        </PanelNotice>
      ) : (
        <section className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)] shadow-[var(--shadow-sm)]" aria-labelledby="unidad-historia-seleccionada">
          <div>
            <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">Unidad seleccionada</p>
            <h2 id="unidad-historia-seleccionada" className="mt-[var(--space-1)] mb-0 break-words text-[length:var(--font-size-xl)] font-extrabold text-[var(--text-primary)]">{unit.nombreUnidadTemporal}</h2>
          </div>
          <PanelNotice tone="info" icon={BookOpen} role="status" title="Editor de capítulos pendiente">
            La unidad ya está marcada para tener historia. La escritura y publicación del capítulo estarán disponibles cuando se integre el editor de historias.
          </PanelNotice>
        </section>
      )}
    </div>
  );
}
