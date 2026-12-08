import { useState } from 'react';
import { ChevronDown, Lightbulb } from 'lucide-react';

const ID = 'diario-guias';

// RF-41: solo referencia. Nada aquí escribe en el campo, valida ni viaja en el
// envío. Se monta cuando ya llegaron las guías: nace abierto si el campo
// estaba vacío y colapsado si ya había texto, para no desplazar lo escrito.
// Después solo el estudiante lo abre o lo cierra; escribir o volver a pintar
// la pantalla no cambia su decisión durante la misma entrada.
export function GuiasOpcionales({ guias, abiertoAlInicio }) {
  const [abierto, setAbierto] = useState(abiertoAlInicio);

  if (guias.length === 0) return null;

  return (
    <section
      aria-labelledby={`${ID}-boton`}
      className="rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)]"
    >
      <h2 className="m-0 text-[length:var(--font-size-md)]">
        <button
          type="button"
          id={`${ID}-boton`}
          aria-expanded={abierto}
          aria-controls={`${ID}-lista`}
          onClick={() => setAbierto(!abierto)}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-[var(--space-3)] rounded-[var(--radius-lg)] border-0 bg-transparent px-[var(--space-3)] text-left font-semibold text-[var(--text-primary)] focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)]"
        >
          <span className="flex items-center gap-[var(--space-2)]">
            <Lightbulb
              size={20}
              strokeWidth={1.75}
              aria-hidden="true"
              className="shrink-0 text-[var(--text-secondary)]"
            />
            Guías opcionales
          </span>
          <ChevronDown
            size={20}
            strokeWidth={1.75}
            aria-hidden="true"
            className={`shrink-0 transition-transform motion-reduce:transition-none ${abierto ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>

      <ul
        id={`${ID}-lista`}
        hidden={!abierto}
        className="m-0 flex list-disc flex-col gap-[var(--space-2)] pr-[var(--space-3)] pb-[var(--space-3)] pl-[var(--space-6)] text-[length:var(--font-size-base)] leading-[var(--line-height-normal)] text-[var(--text-secondary)] [overflow-wrap:anywhere]"
      >
        {guias.map(({ texto }, indice) => (
          // Lista fija: no se reordena ni cambia después de montarse.
          <li key={indice} className="whitespace-pre-line">
            {texto}
          </li>
        ))}
      </ul>
    </section>
  );
}
