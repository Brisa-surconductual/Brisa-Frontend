import { CHART_LEGEND_TEXT as LEGEND, HISTORY_TEXT as T } from '../../../types/indicatorHistory.js';

const CHART_HEIGHT = 160;
// Con muchas unidades (hasta 52) se quitan las cifras y la mayoría de
// etiquetas del eje para que no se encimen; el detalle tiene todos los valores.
const LABEL_LIMIT = 12;

/*
 * RF-76: una columna por unidad, en el orden del backend, con la escala
 * desde 0. Marcas distintas en forma y texto, no solo en color:
 * - valor: barra (llena si es definitivo, con borde punteado si es provisional);
 * - cero: círculo sobre la línea base;
 * - sin dato: casilla punteada, sin barra.
 * No hay líneas entre unidades. La gráfica es decorativa para lectores de
 * pantalla; el detalle por unidad es su equivalente en texto.
 */
function ColumnMark({ column, showValue }) {
  if (column.mark === 'value') {
    return (
      <>
        {showValue && (
          <span className="text-[length:var(--font-size-xs)] font-bold text-[var(--text-primary)] tabular-nums">
            {column.valueLabel}
          </span>
        )}
        <span
          data-mark={column.provisional ? 'provisional' : 'final'}
          className={`w-full max-w-[28px] rounded-t-[var(--radius-sm)] ${
            column.provisional
              ? 'border-2 border-b-0 border-dashed border-[var(--brand-600)] bg-[var(--brand-100)]'
              : 'bg-[var(--brand-500)]'
          }`}
          style={{ height: `max(4px, calc((100% - 20px) * ${column.heightPercent / 100}))` }}
        />
      </>
    );
  }

  if (column.mark === 'zero') {
    return (
      <>
        {showValue && (
          <span className="text-[length:var(--font-size-xs)] font-bold text-[var(--brand-700)] tabular-nums">
            0
          </span>
        )}
        <span
          data-mark="zero"
          // Se encoge con la columna (hasta 52 unidades) sin invadir las vecinas.
          className="aspect-square w-full max-w-[10px] rounded-[var(--radius-full)] border-2 border-[var(--brand-600)] bg-[var(--surface-card)]"
        />
      </>
    );
  }

  return (
    <>
      {showValue && <span className="text-[length:var(--font-size-xs)] text-[var(--text-muted)]">–</span>}
      <span
        data-mark="none"
        className="aspect-square w-full max-w-[10px] rounded-[var(--radius-sm)] border border-dashed border-[var(--neutral-400)]"
      />
    </>
  );
}

function Legend({ hasProvisional, hasFinal, hasZero, hasNone }) {
  const items = [
    hasFinal && {
      key: 'final',
      text: LEGEND.final,
      swatch: 'h-[12px] w-[8px] rounded-t-[2px] bg-[var(--brand-500)]',
    },
    hasProvisional && {
      key: 'provisional',
      text: LEGEND.provisional,
      swatch:
        'h-[12px] w-[8px] rounded-t-[2px] border border-b-0 border-dashed border-[var(--brand-600)] bg-[var(--brand-100)]',
    },
    hasZero && {
      key: 'zero',
      text: LEGEND.zero,
      swatch: 'h-[10px] w-[10px] rounded-[var(--radius-full)] border-2 border-[var(--brand-600)]',
    },
    hasNone && {
      key: 'none',
      text: LEGEND.none,
      swatch: 'h-[10px] w-[10px] rounded-[2px] border border-dashed border-[var(--neutral-400)]',
    },
  ].filter(Boolean);

  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-[var(--space-4)] gap-y-[var(--space-1)] p-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-[var(--space-1)]">
          <span aria-hidden="true" className={item.swatch} />
          {item.text}
        </li>
      ))}
    </ul>
  );
}

export function NumericHistoryChart({ chart }) {
  const { columns } = chart;
  const dense = columns.length > LABEL_LIMIT;
  const gridStyle = { gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` };
  const gap = dense ? 'gap-[1px]' : 'gap-[var(--space-1)]';

  return (
    <figure className="m-0 flex min-w-0 flex-col gap-[var(--space-3)]">
      <figcaption className="text-[length:var(--font-size-sm)] text-pretty text-[var(--text-secondary)]">
        {chart.scaleText}
      </figcaption>

      <div aria-hidden="true" className="flex min-w-0 flex-col gap-[var(--space-1)]">
        {/* Máximo de la escala sobre una guía punteada, discreta. */}
        <span className="border-b border-dashed border-[var(--surface-border)] pb-[2px] text-[length:var(--font-size-xs)] text-[var(--text-muted)] tabular-nums">
          {chart.maxText}
        </span>

        <div
          className={`grid items-end border-b border-[var(--surface-border)] ${gap}`}
          style={{ ...gridStyle, height: CHART_HEIGHT }}
        >
          {columns.map((column) => (
            <div
              key={column.id}
              title={column.title}
              className="flex h-full min-w-0 flex-col items-center justify-end gap-[2px] pb-[2px]"
            >
              <ColumnMark column={column} showValue={!dense} />
            </div>
          ))}
        </div>

        {dense ? (
          // Solo los extremos, sin recortarlos al ancho de una columna.
          <div className="flex justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
            <span>{columns[0].axisLabel}</span>
            <span>{columns.at(-1).axisLabel}</span>
          </div>
        ) : (
          <div
            className={`grid text-center text-[10px] text-[var(--text-muted)] tabular-nums ${gap}`}
            style={gridStyle}
          >
            {columns.map((column) => (
              <span key={column.id} className="min-w-0">
                {column.axisLabel}
              </span>
            ))}
          </div>
        )}
      </div>

      <Legend
        hasFinal={columns.some((column) => column.mark === 'value' && !column.provisional)}
        hasProvisional={columns.some((column) => column.mark === 'value' && column.provisional)}
        hasZero={columns.some((column) => column.mark === 'zero')}
        hasNone={columns.some((column) => column.mark === 'none')}
      />

      <p className="sr-only">{T.detailTitle}: los valores de cada unidad están en la lista siguiente.</p>
    </figure>
  );
}
