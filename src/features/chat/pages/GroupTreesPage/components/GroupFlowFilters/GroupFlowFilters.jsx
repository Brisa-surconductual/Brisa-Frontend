import { AlertTriangle, FilterX } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';

import { ChatAdminNotice } from '../../../../components/ChatAdminNotice/index.js';
import { ESTADO_FLUJO_ETIQUETA } from '../../../../types/estadoFlujo.js';
import { DateRangeField } from '../DateRangeField/index.js';

/*
 * Búsqueda de flujos grupales: un control por cada dato de la unidad temporal
 * más el estado. Filtra al cambiar, sin botón de buscar; el número y el nombre
 * solo ofrecen las unidades del cronograma elegido.
 */
export function GroupFlowFilters({
  filtros,
  opciones,
  estado,
  estadoOptions,
  cargandoUnidades = false,
  unidadesError = '',
  sinUnidades = false,
  hayFiltros = false,
  total = null,
  onChangeEstado,
  onChangeFiltros,
  onClear,
}) {
  const bloqueado = cargandoUnidades || Boolean(unidadesError);
  const placeholder = cargandoUnidades ? 'Consultando...' : 'Todos';
  const cambiar = (campo) => (event) =>
    onChangeFiltros({ [campo]: event.target.value });

  return (
    <section
      aria-labelledby="buscar-flujos-titulo"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)]"
    >
      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-[var(--space-3)]">
        <h2
          id="buscar-flujos-titulo"
          className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
        >
          Buscar flujos
        </h2>

        {hayFiltros && (
          <Button variant="secondary" onClick={onClear}>
            <FilterX size={18} strokeWidth={1.8} aria-hidden="true" />
            Limpiar filtros
          </Button>
        )}
      </div>

      {unidadesError && (
        <ChatAdminNotice
          tone="warning"
          icon={AlertTriangle}
          role="alert"
          title="No se pudieron consultar las unidades"
        >
          {unidadesError} Por ahora solo puedes filtrar por estado.
        </ChatAdminNotice>
      )}

      <div className="grid grid-cols-1 gap-[var(--space-4)] sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1.4fr_1fr]">
        <SelectField
          id="filtro-cronograma"
          label="Cronograma"
          placeholder={placeholder}
          value={filtros.cronograma}
          disabled={bloqueado}
          options={opciones.cronograma}
          onChange={cambiar('cronograma')}
        />
        <SelectField
          id="filtro-numero"
          label="Número de unidad"
          placeholder={placeholder}
          value={filtros.numero}
          disabled={bloqueado}
          options={opciones.numero}
          onChange={cambiar('numero')}
        />
        <SelectField
          id="filtro-nombre"
          label="Nombre de la unidad"
          placeholder={placeholder}
          value={filtros.nombre}
          disabled={bloqueado}
          options={opciones.nombre}
          onChange={cambiar('nombre')}
        />
        <DateRangeField
          id="filtro-fechas"
          label="Fechas"
          desde={filtros.desde}
          hasta={filtros.hasta}
          periodos={opciones.periodos}
          placeholder={cargandoUnidades ? 'Consultando...' : 'Todas'}
          disabled={bloqueado}
          error={
            (filtros.desde || filtros.hasta) && sinUnidades
              ? 'Ninguna unidad incluye esas fechas.'
              : ''
          }
          onChange={onChangeFiltros}
        />
        <SelectField
          id="filtro-estado"
          label="Estado"
          placeholder="Todos"
          value={estado}
          options={estadoOptions.map((value) => ({
            value,
            label: ESTADO_FLUJO_ETIQUETA[value] ?? value,
          }))}
          onChange={(event) => onChangeEstado(event.target.value)}
        />
      </div>

      <p
        role="status"
        className="m-0 min-h-[1.5em] text-[length:var(--font-size-sm)] font-semibold text-[var(--text-secondary)]"
      >
        {total !== null &&
          (total === 1 ? '1 flujo encontrado' : `${total} flujos encontrados`)}
      </p>
    </section>
  );
}
