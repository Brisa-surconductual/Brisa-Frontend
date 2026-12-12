import { useEffect, useId, useRef, useState } from 'react';
import { SunMoon, X } from 'lucide-react';

import { ThemeSelector } from '@/shared/components/ui/ThemeSelector/index.js';

import { useTheme } from '../useTheme.js';

/*
 * Hoja del selector de tema del estudiante (RF-163): abajo en móvil,
 * centrada en pantallas anchas. Escape, la X y tocar fuera la cierran.
 * Lo que haya detrás sigue montado: no se pierde lo escrito.
 */
export function AppearanceSheet({ onClose }) {
  const dialogRef = useRef(null);
  const tituloId = useId();
  const { preferencia, errorGuardado, setPreferencia } = useTheme();

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={tituloId}
      onClose={onClose}
      // El velo es el propio <dialog>; el contenido lo cubre entero.
      onClick={({ target, currentTarget }) => {
        if (target === currentTarget) currentTarget.close();
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-[520px] rounded-t-[var(--radius-2xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-0 text-[var(--text-primary)] shadow-[var(--shadow-lg)] transition-[opacity,translate] duration-200 backdrop:bg-[color-mix(in_srgb,var(--neutral-900)_55%,transparent)] motion-reduce:transition-none md:mb-auto md:rounded-[var(--radius-2xl)] starting:translate-y-[var(--space-5)] starting:opacity-0"
    >
      <div className="flex flex-col gap-[var(--space-3)] p-[var(--space-5)] pb-[calc(var(--space-5)+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-[var(--space-3)]">
          <h2
            id={tituloId}
            className="m-0 text-[length:var(--font-size-lg)] font-extrabold"
          >
            Apariencia
          </h2>

          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => dialogRef.current.close()}
            className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-[var(--radius-full)] border-0 bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
          >
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <ThemeSelector
          value={preferencia}
          errorGuardado={errorGuardado}
          onChange={setPreferencia}
        />
      </div>
    </dialog>
  );
}

export function AppearanceMenu() {
  const [abierta, setAbierta] = useState(false);
  const botonRef = useRef(null);

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        aria-label="Apariencia"
        aria-haspopup="dialog"
        onClick={() => setAbierta(true)}
        className="inline-flex size-[44px] shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none motion-reduce:transition-none"
      >
        <SunMoon size={20} strokeWidth={1.8} aria-hidden="true" />
      </button>

      {abierta && (
        <AppearanceSheet
          onClose={() => {
            setAbierta(false);
            botonRef.current.focus();
          }}
        />
      )}
    </>
  );
}
