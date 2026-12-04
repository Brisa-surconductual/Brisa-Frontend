import { CircleCheck, Lock } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

function formatearFecha(iso) {
  const fecha = new Date(iso);

  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
}

// RF-46: la confirmación no ofrece editar ni eliminar.
export function EntrySaved({
  fechaHoraRegistro,
  onOtra,
  onHistorial,
  onInicio,
}) {
  const fecha = formatearFecha(fechaHoraRegistro);

  return (
    <div
      role="status"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--success-border)] bg-[var(--success-bg)] p-[var(--space-5)] text-[var(--success-text)]"
    >
      <div className="flex items-start gap-[var(--space-2)]">
        <CircleCheck
          size={20}
          strokeWidth={1.75}
          aria-hidden="true"
          className="shrink-0"
        />
        <div>
          <p className="m-0 font-bold">Entrada guardada</p>
          {fecha && (
            <p className="m-0 text-[length:var(--font-size-sm)]">{fecha}</p>
          )}
        </div>
      </div>

      <p className="m-0 flex items-start gap-[var(--space-2)] text-[length:var(--font-size-sm)]">
        <Lock
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
          className="mt-px shrink-0"
        />
        Una vez guardada, la entrada no puede editarse ni eliminarse.
      </p>

      <div className="flex flex-col gap-[var(--space-2)] sm:flex-row">
        <Button size="large" onClick={onOtra}>
          Escribir otra entrada
        </Button>
        <Button variant="secondary" size="large" onClick={onHistorial}>
          Volver al historial
        </Button>
        <Button variant="secondary" size="large" onClick={onInicio}>
          Volver al inicio
        </Button>
      </div>
    </div>
  );
}
