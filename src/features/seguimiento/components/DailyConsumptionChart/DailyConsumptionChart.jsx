import { REPORT_TYPE } from '../../types/consumptionFrequency.js';

import { DailyConsumptionTable } from './DailyConsumptionTable.jsx';

const CHART_HEIGHT = 160;

/*
 * RF-57: los 14 días que entregó el backend, en su orden. Tres marcas
 * distintas en forma y texto, no solo en color:
 * - consumo positivo: barra proporcional con su valor encima;
 * - cero explícito: círculo sobre la línea base con «0»;
 * - sin reporte: casilla punteada con «–», sin barra.
 * No hay líneas entre días: un día sin reporte no se interpola. La
 * gráfica es decorativa para lectores de pantalla; los valores están en la
 * tabla equivalente.
 */
function DayMark({ day }) {
  if (day.type === REPORT_TYPE.POSITIVE) {
    return (
      <>
        <span className="text-[length:var(--font-size-xs)] font-bold text-[var(--text-primary)] tabular-nums">
          {day.value}
        </span>
        <span
          data-mark="positive"
          className="w-full max-w-[28px] rounded-t-[var(--radius-sm)] bg-[var(--brand-500)]"
          // Se reserva espacio para el número encima de la barra más alta.
          style={{ height: `max(4px, calc((100% - 20px) * ${day.heightPercent / 100}))` }}
        />
      </>
    );
  }

  if (day.type === REPORT_TYPE.ZERO) {
    return (
      <>
        <span className="text-[length:var(--font-size-xs)] font-bold text-[var(--brand-700)] tabular-nums">
          0
        </span>
        <span
          data-mark="zero"
          className="h-[12px] w-[12px] rounded-[var(--radius-full)] border-2 border-[var(--brand-600)] bg-[var(--surface-card)]"
        />
      </>
    );
  }

  return (
    <>
      <span className="text-[length:var(--font-size-xs)] text-[var(--text-muted)]">–</span>
      <span
        data-mark="not-reported"
        className="h-[12px] w-[12px] rounded-[var(--radius-sm)] border border-dashed border-[var(--neutral-400)]"
      />
    </>
  );
}

function Legend() {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-[var(--space-4)] gap-y-[var(--space-1)] p-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
      <li className="flex items-center gap-[var(--space-1)]">
        <span aria-hidden="true" className="h-[12px] w-[8px] rounded-t-[2px] bg-[var(--brand-500)]" />
        Barra: vapeos reportados
      </li>
      <li className="flex items-center gap-[var(--space-1)]">
        <span aria-hidden="true" className="h-[10px] w-[10px] rounded-[var(--radius-full)] border-2 border-[var(--brand-600)]" />
        Círculo con 0: reportaste cero
      </li>
      <li className="flex items-center gap-[var(--space-1)]">
        <span aria-hidden="true" className="h-[10px] w-[10px] rounded-[2px] border border-dashed border-[var(--neutral-400)]" />
        Guion: sin reporte
      </li>
    </ul>
  );
}

export function DailyConsumptionChart({ days }) {
  const first = days[0];
  const last = days.at(-1);

  return (
    <figure className="m-0 flex flex-col gap-[var(--space-3)]">
      <figcaption className="text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
        Del {first.longLabel} al {last.longLabel}.
      </figcaption>

      <div aria-hidden="true" className="flex flex-col gap-[var(--space-2)]">
        <div
          className="grid grid-cols-[repeat(14,minmax(0,1fr))] items-end gap-[2px] border-b border-[var(--surface-border)]"
          style={{ height: CHART_HEIGHT }}
        >
          {days.map((day) => (
            <div
              key={day.date}
              className="flex h-full min-w-0 flex-col items-center justify-end gap-[2px] pb-[2px]"
            >
              <DayMark day={day} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-[2px] text-center text-[10px] text-[var(--text-muted)] tabular-nums">
          {days.map((day) => (
            <span key={day.date}>{day.axisLabel}</span>
          ))}
        </div>
      </div>

      <Legend />

      <DailyConsumptionTable days={days} />
    </figure>
  );
}
