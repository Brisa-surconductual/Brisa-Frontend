import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { ESCALA_DESEO, TEXTO_HISTORIAL } from '../../../types/diario.js';

const EXTREMOS = Object.freeze({ 1: '1 · mínimo', 5: '5 · máximo' });
const OPCIONES_DESEO = ESCALA_DESEO.map((valor) => ({
  value: String(valor),
  label: EXTREMOS[valor] ?? String(valor),
}));

// Sin estados disponibles, su filtro no se muestra (A-096).
export function HistoryFilters({
  valores,
  estados,
  rangoInvalido,
  hayFiltros,
  onCambiar,
  onLimpiar,
}) {
  const cambiar = (campo) => (evento) => onCambiar(campo, evento.target.value);

  return (
    // Sin `color-scheme`, el icono nativo del calendario queda negro en oscuro.
    <div className="flex flex-col gap-[var(--space-3)] [[data-theme=dark]_&]:scheme-dark">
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
        disabled={!hayFiltros}
        onClick={() => {
          onLimpiar();
          // El botón queda deshabilitado: el foco vuelve al primer filtro.
          document.getElementById('historial-desde')?.focus();
        }}
      >
        Limpiar filtros
      </Button>
    </div>
  );
}
