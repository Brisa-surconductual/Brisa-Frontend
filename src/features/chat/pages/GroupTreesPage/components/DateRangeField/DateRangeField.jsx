import { useEffect, useRef, useState } from 'react';
import { CalendarRange } from 'lucide-react';

import { describirRango, rangoEntre } from '../../../../utils/calendario.js';

import { RangeCalendar } from './RangeCalendar.jsx';

/*
 * Rango de fechas en un solo campo: abre un calendario donde el primer clic
 * es la fecha de inicio y el segundo la de fin. Se aplica al elegir la de fin;
 * si se cierra antes, queda el rango anterior.
 */
export function DateRangeField({
  id,
  label,
  desde,
  hasta,
  periodos = [],
  placeholder = 'Todas',
  disabled = false,
  error = '',
  onChange,
}) {
  const [abierto, setAbierto] = useState(false);
  const [inicio, setInicio] = useState('');
  const contenedor = useRef(null);
  const boton = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;

    function cerrarFuera(event) {
      if (!contenedor.current?.contains(event.target)) setAbierto(false);
    }
    function cerrarConEscape(event) {
      if (event.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    }
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('keydown', cerrarConEscape);

    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    boton.current?.focus();
  }

  function elegir(fecha) {
    if (!inicio) {
      setInicio(fecha);
      return;
    }
    onChange(rangoEntre(inicio, fecha));
    cerrar();
  }

  const rango = describirRango(desde, hasta);

  return (
    <div
      ref={contenedor}
      className="relative flex flex-col gap-[6px]"
      onBlur={(event) => {
        const destino = event.relatedTarget;
        if (destino && !contenedor.current?.contains(destino)) {
          setAbierto(false);
        }
      }}
    >
      <span
        id={`${id}-label`}
        className="text-[13px] font-bold text-[var(--text-primary)]"
      >
        {label}
      </span>

      <button
        ref={boton}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-labelledby={`${id}-label ${id}`}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => {
          setInicio('');
          setAbierto(!abierto);
        }}
        className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-[var(--space-2)] rounded-[var(--radius-md)] border-[1.5px] bg-[var(--surface-card)] px-[13px] py-[10px] text-left [font-family:var(--font-sans)] text-[14px] transition-[border-color,box-shadow] duration-120 focus:border-[var(--brand-400)] focus:shadow-[0_0_0_3px_rgb(29_131_120/12%)] focus:outline-none enabled:hover:border-[var(--neutral-300)] disabled:cursor-not-allowed disabled:bg-[var(--surface-hover)] disabled:text-[var(--text-muted)] motion-reduce:transition-none ${
          error ? 'border-[var(--danger)]' : 'border-[var(--surface-border)]'
        } ${disabled ? '' : 'text-[var(--text-primary)]'}`}
      >
        {rango || placeholder}
        <CalendarRange
          size={18}
          strokeWidth={1.7}
          className="shrink-0 text-[var(--text-muted)]"
          aria-hidden="true"
        />
      </button>

      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="m-0 text-[11px] leading-[1.45] font-semibold text-[var(--danger-text)]"
        >
          {error}
        </p>
      )}

      {abierto && (
        <div
          role="dialog"
          aria-label="Elegir rango de fechas"
          className="absolute top-[76px] left-0 z-20 w-[304px] max-w-full rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-3)] shadow-[var(--shadow-lg)] sm:right-0 sm:left-auto sm:max-w-none"
        >
          <RangeCalendar
            desde={inicio || desde}
            hasta={inicio || hasta}
            eligiendoFin={Boolean(inicio)}
            periodos={periodos}
            onElegir={elegir}
            onQuitar={
              rango
                ? () => {
                    onChange({ desde: '', hasta: '' });
                    cerrar();
                  }
                : null
            }
          />
        </div>
      )}
    </div>
  );
}
