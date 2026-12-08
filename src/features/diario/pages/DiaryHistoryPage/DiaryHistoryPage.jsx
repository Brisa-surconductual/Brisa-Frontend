import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { ESTADO_LISTA } from '../../services/historialDiario.js';
import { TEXTO_HISTORIAL } from '../../types/diario.js';
import { GLASS } from '../../utils/glass.js';

import { HistoryDayList } from './components/HistoryDayList.jsx';
import { HistoryEmptyState } from './components/HistoryEmptyState.jsx';
import { HistoryFilters } from './components/HistoryFilters.jsx';
import { HistoryPagination } from './components/HistoryPagination.jsx';
import { useDiaryHistoryPage } from './hooks/useDiaryHistoryPage.js';
import { useEstadosFiltro } from './hooks/useEstadosFiltro.js';

const NUEVA_PATH = '/app/estudiante/diario/nueva';

function EnlaceNuevaEntrada() {
  return (
    <Link
      to={NUEVA_PATH}
      className="inline-flex min-h-[48px] shrink-0 items-center gap-[var(--space-2)] rounded-[var(--radius-full)] bg-[var(--brand-500)] px-[var(--space-5)] font-bold text-[var(--button-primary-text)] no-underline shadow-[var(--shadow-md)] transition-colors duration-150 hover:bg-[var(--brand-600)] motion-reduce:transition-none [html[data-theme=dark]_&]:hover:bg-[var(--brand-400)]"
    >
      <PenLine size={18} strokeWidth={1.8} aria-hidden="true" />
      Nueva entrada
    </Link>
  );
}

// Lo que anuncia el lector de pantalla con cada resultado.
function anuncio({ lista, pagina, total }) {
  if (lista !== ESTADO_LISTA.LISTA) return TEXTO_HISTORIAL[lista];

  const cantidad = total === 1 ? '1 entrada' : `${total} entradas`;

  return `${cantidad}. Página ${pagina.actual} de ${pagina.totalPaginas}`;
}

export function DiaryHistoryPage() {
  const page = useDiaryHistoryPage();
  const estados = useEstadosFiltro();
  const { consulta, rangoInvalido } = page;
  const listo = !rangoInvalido && consulta.estado === 'listo';
  // Con un filtro a medio escribir los campos deben seguir visibles.
  const vacio =
    listo && consulta.lista === ESTADO_LISTA.VACIO && page.filtrosActivos === 0;
  const conEntradas = listo && consulta.lista === ESTADO_LISTA.LISTA;
  const resultados = useRef(null);

  // El botón pulsado se deshabilita o desaparece al cargar: el foco pasa a la
  // zona de resultados, que siempre está montada.
  function irAPagina(numero) {
    resultados.current?.focus();
    page.irAPagina(numero);
  }

  function quitarFiltros() {
    resultados.current?.focus();
    page.limpiarFiltros();
  }

  return (
    <section
      aria-labelledby="historial-titulo"
      className="isolate mx-auto flex w-full max-w-[720px] flex-col gap-[var(--space-5)]"
    >
      {/* Cubre toda la ventana y no se desplaza: sin bordes a la vista. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 -z-10 ${GLASS.fondo}`}
      />

      <header className="flex flex-wrap items-center justify-between gap-[var(--space-3)]">
        <div className="flex flex-col gap-[var(--space-1)]">
          <h1
            id="historial-titulo"
            className="m-0 text-[length:var(--font-size-3xl)] leading-[var(--line-height-tight)] font-bold tracking-[var(--letter-spacing-tight)] text-[var(--text-primary)]"
          >
            Mi diario
          </h1>
          <p className="m-0 text-[var(--text-secondary)]">
            Tus entradas, de la más reciente a la más antigua.
          </p>
        </div>

        {!vacio && <EnlaceNuevaEntrada />}
      </header>

      {!vacio && (
        <HistoryFilters
          valores={page.borrador}
          estados={estados}
          activos={page.filtrosActivos}
          rangoInvalido={rangoInvalido}
          onCambiar={page.cambiarFiltro}
          onLimpiar={page.limpiarFiltros}
        />
      )}

      <div
        ref={resultados}
        tabIndex={-1}
        role="group"
        aria-label="Entradas del diario"
        className="flex scroll-mt-[96px] flex-col gap-[var(--space-5)] focus:outline-none"
      >
        {/* Siempre montada: así se anuncia cada cambio de resultados. */}
        <div
          role="status"
          className={
            conEntradas
              ? 'px-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)]'
              : 'sr-only'
          }
        >
          {listo && <p className="m-0">{anuncio(consulta)}</p>}
        </div>

        {listo && !conEntradas && (
          <HistoryEmptyState lista={consulta.lista}>
            {vacio && <EnlaceNuevaEntrada />}
            {consulta.lista === ESTADO_LISTA.SIN_RESULTADOS && (
              <Button variant="secondary" size="large" onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            )}
          </HistoryEmptyState>
        )}

        {!rangoInvalido && (
          <LoadingRegion
            loading={consulta.estado === 'cargando'}
            label="Cargando el diario"
            skeleton={
              <div className="flex flex-col gap-[var(--space-3)]">
                <SkeletonCard height={160} />
                <SkeletonCard height={160} />
              </div>
            }
          >
            {consulta.estado === 'error' && (
              <ApiErrorMessage
                error={consulta.error}
                onRetry={page.reintentar}
              />
            )}

            {conEntradas && <HistoryDayList entradas={consulta.items} />}
          </LoadingRegion>
        )}
      </div>

      {!rangoInvalido && consulta.estado !== 'error' && (
        <HistoryPagination
          pagina={consulta.pagina}
          cargando={consulta.estado === 'cargando'}
          onIr={irAPagina}
        />
      )}
    </section>
  );
}
