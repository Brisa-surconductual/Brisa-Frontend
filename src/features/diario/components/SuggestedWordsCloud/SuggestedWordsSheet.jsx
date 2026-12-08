import { useEffect, useId, useRef, useState } from 'react';
import { Check, PenLine, X } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';

import { alternarPalabra } from '../../services/sugerenciaDiario.js';
import { TEXTO_SUGERENCIA, TITULO_SUGERENCIA } from '../../types/diario.js';
import { GLASS } from '../../utils/glass.js';

// RF-49: tamaño según la relevancia (peso 1 a 5) que define psicología.
const TAMANO = Object.freeze({
  1: 'text-[length:var(--font-size-sm)] font-medium',
  2: 'text-[length:var(--font-size-base)] font-medium',
  3: 'text-[length:var(--font-size-lg)] font-semibold',
  4: 'text-[length:var(--font-size-xl)] font-semibold',
  5: 'text-[length:var(--font-size-2xl)] font-bold',
});

function Palabra({ palabra, peso, elegida, bloqueada, ocupada, onAlternar }) {
  return (
    <button
      type="button"
      aria-pressed={elegida}
      // Con el máximo sigue enfocable: el aviso explica por qué no entra.
      aria-disabled={bloqueada || undefined}
      disabled={ocupada}
      onClick={onAlternar}
      className={`inline-flex min-h-[44px] max-w-full items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-3)] py-[var(--space-1)] text-left leading-[var(--line-height-tight)] break-words transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-600)] motion-reduce:transition-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${TAMANO[peso]} ${
        elegida
          ? 'border-[var(--glass-brand-border)] bg-[var(--glass-brand-bg)] text-[var(--glass-brand-text)]'
          : 'border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--brand-700)] hover:bg-[var(--brand-50)]'
      }`}
    >
      {elegida && (
        <Check
          size={18}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0"
        />
      )}
      {palabra}
    </button>
  );
}

/*
 * Hoja no modal: por debajo de `z-30`, así el botón SOS (RF-43) y la
 * navegación siguen encima y a un toque. Tocar el velo cuenta como cerrar.
 */
export function SuggestedWordsSheet({
  sugerencia,
  ocupada = false,
  error = null,
  onEscribir,
  onIgnorar,
}) {
  const { evento, palabras, maxSeleccion } = sugerencia;
  const [seleccion, setSeleccion] = useState([]);
  const hojaRef = useRef(null);
  const tituloRef = useRef(null);
  const tituloId = useId();
  const ayudaId = useId();
  const completa = seleccion.length >= maxSeleccion;

  useEffect(() => {
    const hoja = hojaRef.current;
    const origen = document.activeElement;

    if (!hoja.open) hoja.show();
    tituloRef.current.focus({ preventScroll: true });

    return () => {
      // Al cerrar, el foco vuelve solo si seguía dentro de la hoja.
      const activo = document.activeElement;
      const huerfano = activo === document.body || hoja.contains(activo);

      if (huerfano && origen?.isConnected) origen.focus();
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onIgnorar}
        className="fixed inset-0 z-[24] bg-[color-mix(in_srgb,var(--neutral-900)_35%,transparent)] backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0"
      />

      <dialog
        ref={hojaRef}
        aria-labelledby={tituloId}
        aria-describedby={ayudaId}
        onKeyDown={({ key }) => {
          if (key === 'Escape') onIgnorar();
        }}
        className={`fixed inset-x-[var(--space-3)] top-auto bottom-[calc(64px+env(safe-area-inset-bottom)+var(--space-2))] z-[25] m-0 mx-auto max-h-[calc(100dvh-200px-env(safe-area-inset-bottom))] w-auto max-w-[520px] flex-col overflow-hidden rounded-[var(--radius-3xl)] p-0 text-[var(--text-primary)] transition-[opacity,translate] duration-300 open:flex motion-reduce:transition-none md:bottom-[var(--space-4)] md:max-h-[calc(100dvh-120px)] starting:translate-y-[24px] starting:opacity-0 ${GLASS.panel}`}
      >
        <div className="flex shrink-0 items-start gap-[var(--space-2)] px-[var(--space-5)] pt-[var(--space-5)] pb-[var(--space-3)]">
          <div className="flex flex-1 flex-col gap-[var(--space-1)]">
            <h2
              id={tituloId}
              ref={tituloRef}
              tabIndex={-1}
              className="m-0 text-[length:var(--font-size-lg)] leading-[var(--line-height-tight)] font-bold text-balance focus:outline-none"
            >
              {TITULO_SUGERENCIA[evento]}
            </h2>
            <p
              id={ayudaId}
              aria-live="polite"
              className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
            >
              {completa
                ? TEXTO_SUGERENCIA.completa(maxSeleccion)
                : TEXTO_SUGERENCIA.ayuda(maxSeleccion)}
            </p>
          </div>

          <button
            type="button"
            aria-label={TEXTO_SUGERENCIA.CERRAR}
            disabled={ocupada}
            onClick={onIgnorar}
            className="-mt-[var(--space-2)] -mr-[var(--space-2)] inline-flex size-[44px] shrink-0 items-center justify-center rounded-[var(--radius-full)] border-0 bg-transparent text-[var(--text-secondary)] enabled:hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-[var(--brand-600)]"
          >
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-col gap-[var(--space-3)] overflow-y-auto px-[var(--space-5)] py-[var(--space-1)]">
          <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-[var(--space-2)] gap-y-[var(--space-1)] p-0">
            {palabras.map(({ palabra, peso }) => {
              const elegida = seleccion.includes(palabra);

              return (
                <li key={palabra} className="max-w-full">
                  <Palabra
                    palabra={palabra}
                    peso={peso}
                    elegida={elegida}
                    bloqueada={completa && !elegida}
                    ocupada={ocupada}
                    onAlternar={() =>
                      setSeleccion(
                        alternarPalabra(seleccion, palabra, maxSeleccion),
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>

          {error && <ApiErrorMessage error={error} />}
        </div>

        {/* Fuera del desplazamiento. Bajo el botón queda la franja del SOS,
            que desde `lg` ya no coincide con la hoja. */}
        <div className="shrink-0 px-[var(--space-5)] pt-[var(--space-3)] pb-[calc(48px+var(--space-5))] lg:pb-[var(--space-5)]">
          <Button
            size="large"
            fullWidth
            disabled={seleccion.length === 0}
            loading={ocupada}
            loadingText="Abriendo…"
            onClick={() => onEscribir(seleccion)}
          >
            <PenLine size={18} strokeWidth={1.8} aria-hidden="true" />
            {TEXTO_SUGERENCIA.ESCRIBIR}
          </Button>
        </div>
      </dialog>
    </>
  );
}
