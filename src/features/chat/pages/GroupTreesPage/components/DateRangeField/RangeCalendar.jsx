import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import {
  DIAS_SEMANA,
  casillasDelMes,
  fechaLarga,
  hoy,
  mesDe,
  nombreMes,
  sumarDias,
  sumarMeses,
} from '../../../../utils/calendario.js';

const PASO_TECLA = Object.freeze({
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
});

const NAV_CLASS =
  'inline-flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-md)] border-0 bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]';

const incluye = (fecha, { desde, hasta }) => desde <= fecha && fecha <= hasta;

// Día con el que abre: el rango elegido, hoy si hay unidad, o la primera.
function diaInicial(desde, periodos) {
  const fechaHoy = hoy();
  if (desde) return desde;
  if (periodos.some((periodo) => incluye(fechaHoy, periodo))) return fechaHoy;
  return periodos.map((periodo) => periodo.desde).sort()[0] ?? fechaHoy;
}

function claseDia({ extremo, dentro }) {
  if (extremo) {
    return 'bg-[var(--brand-500)] font-bold text-[var(--button-primary-text)]';
  }
  return dentro
    ? 'bg-[var(--brand-100)] text-[var(--brand-800)]'
    : 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-hover)]';
}

/*
 * Mes con los días del rango. Los días con punto tienen unidad temporal.
 * Teclado: flechas para moverse y RePág/AvPág para cambiar de mes.
 */
export function RangeCalendar({
  desde,
  hasta,
  eligiendoFin,
  periodos,
  onElegir,
  onQuitar,
}) {
  const [dia, setDia] = useState(() => diaInicial(desde, periodos));
  const [mes, setMes] = useState(() => mesDe(dia));
  const rejilla = useRef(null);
  // Si se cambió de mes con los botones, se entra por su primer día.
  const diaActivo = mesDe(dia) === mes ? dia : `${mes}-01`;

  useEffect(() => {
    rejilla.current?.querySelector(`[data-fecha="${dia}"]`)?.focus();
  }, [dia]);

  function irA(fecha) {
    setDia(fecha);
    setMes(mesDe(fecha));
  }

  function moverConTeclado(event) {
    const paso = PASO_TECLA[event.key];

    if (paso) irA(sumarDias(diaActivo, paso));
    else if (event.key === 'PageUp') irA(`${sumarMeses(mes, -1)}-01`);
    else if (event.key === 'PageDown') irA(`${sumarMeses(mes, 1)}-01`);
    else return;

    event.preventDefault();
  }

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Mes anterior"
          className={NAV_CLASS}
          onClick={() => setMes(sumarMeses(mes, -1))}
        >
          <ChevronLeft size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          className="text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)] first-letter:uppercase"
        >
          {nombreMes(mes)}
        </span>
        <button
          type="button"
          aria-label="Mes siguiente"
          className={NAV_CLASS}
          onClick={() => setMes(sumarMeses(mes, 1))}
        >
          <ChevronRight size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={rejilla}
        role="group"
        aria-label={nombreMes(mes)}
        className="grid grid-cols-7 gap-y-[2px]"
        onKeyDown={moverConTeclado}
      >
        {DIAS_SEMANA.map(({ corto, nombre }) => (
          <span
            key={nombre}
            aria-hidden="true"
            className="py-[var(--space-1)] text-center text-[11px] font-bold text-[var(--text-muted)]"
          >
            {corto}
          </span>
        ))}

        {casillasDelMes(mes).map((fecha, indice) => {
          if (!fecha) return <span key={`hueco-${indice}`} />;

          const extremo = fecha === desde || fecha === hasta;
          const dentro = Boolean(
            desde && hasta && incluye(fecha, { desde, hasta }),
          );
          const conUnidad = periodos.some((periodo) => incluye(fecha, periodo));

          return (
            <button
              key={fecha}
              type="button"
              data-fecha={fecha}
              tabIndex={fecha === diaActivo ? 0 : -1}
              aria-label={`${fechaLarga(fecha)}${conUnidad ? ', con unidad temporal' : ''}`}
              aria-pressed={extremo || dentro}
              onClick={() => {
                setDia(fecha);
                onElegir(fecha);
              }}
              className={`relative h-[40px] cursor-pointer rounded-[var(--radius-md)] border-0 text-[13px] tabular-nums ${claseDia({ extremo, dentro })}`}
            >
              {Number(fecha.slice(8))}
              {conUnidad && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-[4px] left-1/2 size-[4px] -translate-x-1/2 rounded-[var(--radius-full)] bg-current"
                />
              )}
            </button>
          );
        })}
      </div>

      <p
        role="status"
        className="m-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]"
      >
        <strong className="text-[var(--text-primary)]">
          {eligiendoFin
            ? 'Elige la fecha de fin.'
            : 'Elige la fecha de inicio.'}
        </strong>{' '}
        Los días con punto tienen unidad.
      </p>

      {onQuitar && (
        <Button variant="secondary" size="small" onClick={onQuitar}>
          Quitar fechas
        </Button>
      )}
    </div>
  );
}
