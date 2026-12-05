import { useEffect, useId, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { alternarPalabra } from '../../services/sugerenciaDiario.js';
import { TEXTO_SUGERENCIA, TITULO_SUGERENCIA } from '../../types/diario.js';

import { devolverFoco, escucharCierre } from './cierreHoja.js';

const FOCO =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-600)]';

/*
 * RF-49: nube de palabras como hoja inferior no bloqueante. No es modal
 * (RF-43: el botón SOS sigue encima y a un toque), así que no atrapa el
 * foco. La capa y la hoja quedan por debajo de `z-30` (SOS y navegación).
 */
export function SuggestedWordsSheet({
  sugerencia,
  ocupada = false,
  toqueExento,
  onAceptar,
  onIgnorar,
}) {
  const { evento, palabras, maxSeleccion } = sugerencia;
  const [seleccion, setSeleccion] = useState([]);
  const hojaRef = useRef(null);
  const tituloRef = useRef(null);
  const tituloId = useId();
  const subtituloId = useId();
  const completa = seleccion.length >= maxSeleccion;

  useEffect(() => {
    const hoja = hojaRef.current;
    const origen = document.activeElement;

    if (!hoja.open) hoja.show();
    tituloRef.current.focus();

    return () => devolverFoco({ documento: document, hoja, origen });
  }, []);

  useEffect(
    () =>
      escucharCierre({
        documento: document,
        hoja: hojaRef.current,
        exento: toqueExento,
        cerrar: onIgnorar,
      }),
    [toqueExento, onIgnorar],
  );

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[24] bg-[rgb(22_21_16/50%)]"
      />
      <dialog
        ref={hojaRef}
        aria-modal="false"
        aria-labelledby={tituloId}
        aria-describedby={subtituloId}
        className="fixed inset-x-0 top-auto bottom-[calc(64px+env(safe-area-inset-bottom))] z-[25] m-0 mx-auto max-h-[calc(100dvh-140px-env(safe-area-inset-bottom))] w-full max-w-[480px] overflow-hidden rounded-t-[var(--radius-2xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-0 pb-[calc(48px+var(--space-6))] text-[var(--text-primary)] shadow-[var(--shadow-lg)] open:flex open:flex-col md:bottom-0"
      >
        {/* El scroll va aquí dentro: la franja del SOS queda libre siempre. */}
        <div className="min-h-0 overflow-y-auto px-[var(--space-5)] pt-[var(--space-5)] pb-[var(--space-1)]">
          <div className="flex items-start gap-[var(--space-3)]">
            <h2
              id={tituloId}
              ref={tituloRef}
              tabIndex={-1}
              className={`m-0 flex-1 text-[length:var(--font-size-md)] font-extrabold ${FOCO}`}
            >
              {TITULO_SUGERENCIA[evento]}
            </h2>
            <button
              type="button"
              aria-label={TEXTO_SUGERENCIA.CERRAR}
              disabled={ocupada}
              onClick={onIgnorar}
              className={`inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[var(--radius-full)] text-[var(--text-secondary)] enabled:hover:bg-[var(--surface-hover)] ${FOCO}`}
            >
              <X size={20} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>

          <p
            id={subtituloId}
            className="mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
          >
            {TEXTO_SUGERENCIA.SUBTITULO}
          </p>

          <ul className="m-0 flex list-none flex-wrap gap-[var(--space-2)] p-0">
            {palabras.map((palabra) => {
              const elegida = seleccion.includes(palabra);

              return (
                <li key={palabra}>
                  <button
                    type="button"
                    aria-pressed={elegida}
                    // Con el máximo siguen enfocables: el aviso explica por qué.
                    aria-disabled={(completa && !elegida) || undefined}
                    disabled={ocupada}
                    onClick={() =>
                      setSeleccion(
                        alternarPalabra(seleccion, palabra, maxSeleccion),
                      )
                    }
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-full)] border-[1.5px] px-[var(--space-4)] text-[length:var(--font-size-sm)] font-semibold break-words transition-colors duration-150 motion-reduce:transition-none aria-disabled:opacity-50 ${
                      elegida
                        ? 'border-[var(--brand-500)] bg-[var(--brand-500)] text-[var(--button-primary-text)]'
                        : 'border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-primary)]'
                    } ${FOCO}`}
                  >
                    {elegida && (
                      <Check size={16} strokeWidth={1.8} aria-hidden="true" />
                    )}
                    {palabra}
                  </button>
                </li>
              );
            })}
          </ul>

          <p
            aria-live="polite"
            className="my-[var(--space-3)] min-h-[1.5em] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
          >
            {completa ? TEXTO_SUGERENCIA.limite(maxSeleccion) : ''}
          </p>

          <div className="flex flex-col gap-[var(--space-2)]">
            <Button
              size="large"
              fullWidth
              disabled={seleccion.length === 0}
              loading={ocupada}
              onClick={() => onAceptar(seleccion)}
            >
              {TEXTO_SUGERENCIA.ESCRIBIR}
            </Button>
            <Button
              variant="ghost"
              size="large"
              fullWidth
              disabled={ocupada}
              onClick={onIgnorar}
            >
              {TEXTO_SUGERENCIA.IGNORAR}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
