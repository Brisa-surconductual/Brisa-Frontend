import { CircleHelp, Clock, Heart } from 'lucide-react';

import { ESCALA_DESEO } from '../../../types/diario.js';
import { horaBogota } from '../../../utils/diaBogota.js';
import { GLASS } from '../../../utils/glass.js';

const ETIQUETA =
  'inline-flex min-h-[32px] items-center gap-[var(--space-2)] rounded-[var(--radius-full)] border border-[var(--glass-border)] px-[var(--space-3)] py-[var(--space-1)]';

// Refuerzo visual del nivel; el valor siempre va en texto.
function PuntosDeseo({ nivel }) {
  return (
    <span aria-hidden="true" className="inline-flex gap-[3px]">
      {ESCALA_DESEO.map((valor) => (
        <span
          key={valor}
          className={`size-[8px] rounded-[var(--radius-full)] border border-[var(--brand-500)] ${
            valor <= nivel ? 'bg-[var(--brand-500)]' : ''
          }`}
        />
      ))}
    </span>
  );
}

// RF-46: solo lectura. El texto va como hijo de React, nunca como HTML.
export function HistoryEntryCard({ entrada }) {
  const { texto, etiquetaEstado, nivel, noSeguro, fechaHoraRegistro } = entrada;

  return (
    <article
      className={`flex flex-col gap-[var(--space-3)] rounded-[var(--radius-2xl)] p-[var(--space-4)] transition-opacity duration-300 motion-reduce:transition-none sm:p-[var(--space-5)] starting:opacity-0 ${GLASS.tarjeta}`}
    >
      <p className="m-0 flex items-center gap-[var(--space-2)] text-[length:var(--font-size-sm)] font-semibold text-[var(--text-secondary)]">
        <Clock size={16} strokeWidth={1.8} aria-hidden="true" />
        <time dateTime={fechaHoraRegistro}>
          {horaBogota(fechaHoraRegistro)}
        </time>
      </p>

      <p className="m-0 text-[length:var(--font-size-base)] leading-[var(--line-height-relaxed)] break-words whitespace-pre-wrap text-[var(--text-primary)]">
        {texto}
      </p>

      <dl className="m-0 flex flex-wrap gap-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--text-primary)]">
        <div className={`${ETIQUETA} bg-[var(--brand-50)]`}>
          <dt>
            <Heart
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
              className="shrink-0 text-[var(--brand-700)]"
            />
            <span className="sr-only">Estado emocional</span>
          </dt>
          <dd className="m-0 font-semibold">{etiquetaEstado}</dd>
        </div>

        <div className={ETIQUETA}>
          <dt className="text-[var(--text-secondary)]">Deseo de consumo</dt>
          <dd className="m-0 inline-flex items-center gap-[var(--space-2)] font-semibold">
            {noSeguro ? (
              <>
                <CircleHelp size={16} strokeWidth={1.8} aria-hidden="true" />
                No estoy seguro
              </>
            ) : (
              <>
                <PuntosDeseo nivel={nivel} />
                {`${nivel} de ${ESCALA_DESEO.length}`}
              </>
            )}
          </dd>
        </div>
      </dl>
    </article>
  );
}
