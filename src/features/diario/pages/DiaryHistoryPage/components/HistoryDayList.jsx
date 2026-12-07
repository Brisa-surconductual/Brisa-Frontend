import { agruparPorDia } from '../../../utils/diaBogota.js';

import { HistoryEntryCard } from './HistoryEntryCard.jsx';

// Una sección por día de Colombia, de la más reciente a la más antigua.
export function HistoryDayList({ entradas }) {
  return agruparPorDia(entradas).map(({ titulo, entradas: delDia }) => {
    const id = `dia-${delDia[0].id}`;

    return (
      <section
        key={id}
        aria-labelledby={id}
        className="flex flex-col gap-[var(--space-3)]"
      >
        <h2
          id={id}
          className="m-0 px-[var(--space-1)] text-[length:var(--font-size-md)] font-bold text-[var(--brand-700)] first-letter:uppercase"
        >
          {titulo}
        </h2>

        <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
          {delDia.map((entrada) => (
            <li key={entrada.id}>
              <HistoryEntryCard entrada={entrada} />
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
