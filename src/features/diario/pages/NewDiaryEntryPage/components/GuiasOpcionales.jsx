import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

// RF-41: solo referencia. Nada aquí escribe en el campo ni viaja en el envío.
export function GuiasOpcionales({ guias, abiertoAlInicio }) {
  // Se fija al montar, es decir, cuando ya llegó la respuesta: si el campo tenía
  // texto, nace colapsado. Como no cambia después, React no vuelve a tocar el
  // atributo `open` y manda lo que haga el estudiante.
  const [abierto] = useState(abiertoAlInicio);

  if (guias.length === 0) return null;

  return (
    <details
      open={abierto}
      className="group rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)]"
    >
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-lg)] px-[var(--space-3)] text-[length:var(--font-size-md)] font-semibold text-[var(--text-primary)] focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)] [&::-webkit-details-marker]:hidden">
        Guías opcionales
        <ChevronDown
          size={20}
          strokeWidth={1.75}
          aria-hidden="true"
          className="shrink-0 group-open:rotate-180"
        />
      </summary>

      <ul className="m-0 flex list-disc flex-col gap-[var(--space-2)] pr-[var(--space-3)] pb-[var(--space-3)] pl-[var(--space-6)] text-[length:var(--font-size-base)] text-[var(--text-secondary)] [overflow-wrap:anywhere]">
        {guias.map(({ texto }, indice) => (
          // Lista fija: no se reordena ni cambia después de montarse.
          <li key={indice}>{texto}</li>
        ))}
      </ul>
    </details>
  );
}
