import { CARD_CLASS } from './cardClass.js';

function Stat({ label, value }) {
  return (
    <div className="flex flex-col gap-[2px]">
      <dt className="text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">{label}</dt>
      <dd className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)] tabular-nums">
        {value}
      </dd>
    </div>
  );
}

/*
 * RF-57: promedio de la unidad tal como lo persiste M05. Sin promedio se
 * muestra «Sin datos suficientes» o «No calculado», nunca 0.
 */
export function UnitSummaryCard({ unit, totalDaysReported }) {
  return (
    <section aria-labelledby="unidad-resumen-titulo" className={CARD_CLASS}>
      <div className="flex flex-col gap-[var(--space-1)]">
        <h2
          id="unidad-resumen-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-bold text-[var(--text-primary)]"
        >
          {unit.name}
        </h2>
        <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
          {unit.stateText}
        </p>
      </div>

      <dl className="m-0 grid grid-cols-1 gap-[var(--space-3)] min-[360px]:grid-cols-3">
        <Stat label="Promedio de vapeos por día reportado" value={unit.averageText} />
        <Stat label="Días reportados" value={unit.daysReported} />
        <Stat label="Días sin reporte" value={unit.daysWithoutReport} />
      </dl>

      <p className="m-0 text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
        Días reportados en todo el programa: {totalDaysReported}
      </p>
    </section>
  );
}
