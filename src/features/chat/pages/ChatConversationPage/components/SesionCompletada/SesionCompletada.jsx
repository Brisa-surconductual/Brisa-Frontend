import { ArrowRight, CircleCheck, House } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { describirAvance } from '../../../../services/sesionConversacional.js';
import { diaHabilitacion } from '../../../../utils/diaHabilitacion.js';

/*
 * RF-31: la sesión terminó (`esTerminal` o estado COMPLETADA). Sustituye
 * al formulario: no se admiten más respuestas y el historial sigue a la
 * vista. El texto es de interfaz y no clínico; el contenido de cierre lo
 * da el nodo final, que se muestra justo antes (A-016, RF-25). `avance` dice
 * qué sigue; `habilitaCierre`, cuándo se abre un nodo final de otro día.
 */
export function SesionCompletada({
  tituloRef,
  avance = null,
  habilitaCierre = null,
  onContinuar,
  onVolverInicio,
}) {
  const { titulo, texto } = describirAvance(avance);
  const diaCierre = diaHabilitacion(habilitaCierre);

  return (
    <section
      aria-labelledby="sesion-completada-titulo"
      className="flex flex-col gap-[var(--space-3)] rounded-[var(--radius-xl)] border border-[var(--success-border)] bg-[var(--success-bg)] p-[var(--space-4)] shadow-[var(--glass-shadow)] text-[var(--success-text)]"
    >
      <h2
        id="sesion-completada-titulo"
        ref={tituloRef}
        tabIndex={-1}
        className="m-0 flex items-center gap-[var(--space-2)] text-[length:var(--font-size-md)] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-600)]"
      >
        <CircleCheck
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0"
        />
        {titulo}
      </h2>

      <p className="m-0 text-[length:var(--font-size-sm)] text-pretty">
        {texto}
        {diaCierre &&
          ` El mensaje final de esta conversación se abre el ${diaCierre}.`}
      </p>

      {avance?.disponible && (
        <Button size="large" onClick={onContinuar}>
          Continuar
          <ArrowRight size={20} strokeWidth={1.8} aria-hidden="true" />
        </Button>
      )}

      <Button variant="secondary" size="large" onClick={onVolverInicio}>
        <House size={20} strokeWidth={1.8} aria-hidden="true" />
        Volver al inicio
      </Button>
    </section>
  );
}
