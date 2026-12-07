import { ChevronDown, SlidersHorizontal } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { ESCALA_DESEO, TEXTO_HISTORIAL } from '../../../types/diario.js';
import { GLASS } from '../../../utils/glass.js';

const EXTREMOS = Object.freeze({ 1: '1 · mínimo', 5: '5 · máximo' });
const OPCIONES_DESEO = ESCALA_DESEO.map((valor) => ({
  value: String(valor),
  label: EXTREMOS[valor] ?? String(valor),
}));

function resumen(activos, rangoInvalido) {
  if (rangoInvalido) return 'Revisa las fechas';
  if (activos === 0) return null;

  return activos === 1 ? '1 activo' : `${activos} activos`;
}

// Plegado por defecto: en el móvil lo primero son las entradas.
// Sin estados disponibles, su filtro no se muestra (A-096).
export function HistoryFilters({
  valores,
  estados,
  activos,
  rangoInvalido,
  onCambiar,
  onLimpiar,
}) {
  const cambiar = (campo) => (evento) => onCambiar(campo, evento.target.value);
  const aviso = resumen(activos, rangoInvalido);

  return (
    <details className={`group rounded-[var(--radius-2xl)] ${GLASS.panel}`}>
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-[var(--space-2)] rounded-[var(--radius-2xl)] px-[var(--space-4)] font-bold text-[var(--text-primary)] [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
          className="text-[var(--brand-700)]"
        />
        Filtrar entradas
        {aviso && (
          <span
            className={`rounded-[var(--radius-full)] px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] ${
              rangoInvalido
                ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                : 'bg-[var(--brand-100)] text-[var(--brand-800)]'
            }`}
          >
            {aviso}
          </span>
        )}
        <ChevronDown
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
          className="ml-auto transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>

      {/* Sin `color-scheme`, el ícono nativo del calendario queda negro en oscuro. */}
      <div className="flex flex-col gap-[var(--space-4)] px-[var(--space-4)] pt-[var(--space-1)] pb-[var(--space-4)] [html[data-theme=dark]_&]:scheme-dark">
        <div className="grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
          <TextField
            id="historial-desde"
            type="date"
            label="Desde"
            value={valores.fechaInicio}
            onChange={cambiar('fechaInicio')}
          />
          <TextField
            id="historial-hasta"
            type="date"
            label="Hasta"
            value={valores.fechaFin}
            error={rangoInvalido ? TEXTO_HISTORIAL.RANGO_INVALIDO : ''}
            onChange={cambiar('fechaFin')}
          />
          {estados.length > 0 && (
            <SelectField
              id="historial-estado"
              label="Estado emocional"
              placeholder="Todos"
              options={estados.map(({ codigo, etiqueta }) => ({
                value: codigo,
                label: etiqueta,
              }))}
              value={valores.codigoEstado}
              onChange={cambiar('codigoEstado')}
            />
          )}
          <SelectField
            id="historial-deseo"
            label="Nivel de deseo de consumo"
            placeholder="Todos"
            options={OPCIONES_DESEO}
            value={valores.nivel}
            onChange={cambiar('nivel')}
          />
        </div>

        <Button
          variant="secondary"
          size="large"
          className="self-start"
          disabled={activos === 0}
          onClick={() => {
            onLimpiar();
            // El botón queda deshabilitado: el foco vuelve al primer filtro.
            document.getElementById('historial-desde')?.focus();
          }}
        >
          Limpiar filtros
        </Button>
      </div>
    </details>
  );
}
