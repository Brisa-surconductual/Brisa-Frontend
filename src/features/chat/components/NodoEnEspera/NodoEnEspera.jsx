import { CalendarClock, House } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { diaHabilitacion } from '../../utils/diaHabilitacion.js';

/*
 * RF-24 / RF-22: el siguiente nodo es de un día que todavía no llega. No se
 * muestra su contenido ni su formulario; ese día, desde las 00:00 de Colombia,
 * se puede continuar sin hacer nada más. Una pausa del cronograma lo aplaza.
 */
export function NodoEnEspera({
  habilitaAprox,
  textoVolver = 'Volver al inicio',
  onVolverInicio,
}) {
  const dia = diaHabilitacion(habilitaAprox);

  return (
    <section
      aria-labelledby="nodo-en-espera-titulo"
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-xl)] border border-[var(--info-border)] bg-[var(--info-bg)] p-[var(--space-4)] text-[var(--info-text)] shadow-[var(--glass-shadow)]"
    >
      <h2
        id="nodo-en-espera-titulo"
        className="m-0 flex items-center gap-[var(--space-2)] text-[length:var(--font-size-md)] font-bold"
      >
        <CalendarClock
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0"
        />
        {dia ? `Continúa el ${dia}` : 'Por hoy es todo'}
      </h2>

      <p className="m-0 text-[length:var(--font-size-sm)] text-pretty">
        {dia
          ? 'Por hoy es todo. Tus respuestas quedaron guardadas.'
          : 'Podrás continuar cuando avance tu cronograma. Tus respuestas quedaron guardadas.'}
      </p>

      <Button variant="secondary" size="large" onClick={onVolverInicio}>
        <House size={20} strokeWidth={1.8} aria-hidden="true" />
        {textoVolver}
      </Button>
    </section>
  );
}
