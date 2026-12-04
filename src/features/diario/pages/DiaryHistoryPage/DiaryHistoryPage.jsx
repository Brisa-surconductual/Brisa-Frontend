import { useRef } from 'react';
import { Link } from 'react-router-dom';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { ESTADO_LISTA } from '../../services/historialDiario.js';
import { TEXTO_HISTORIAL } from '../../types/diario.js';

import { HistoryEntryCard } from './components/HistoryEntryCard.jsx';
import { HistoryFilters } from './components/HistoryFilters.jsx';
import { HistoryPagination } from './components/HistoryPagination.jsx';
import { useDiaryHistoryPage } from './hooks/useDiaryHistoryPage.js';
import { useEstadosFiltro } from './hooks/useEstadosFiltro.js';

const NUEVA_PATH = '/app/estudiante/diario/nueva';

function EnlaceNuevaEntrada() {
  return (
    <Link
      to={NUEVA_PATH}
      className="inline-flex min-h-[48px] items-center self-start rounded-[var(--radius-md)] bg-[var(--brand-500)] px-[var(--space-5)] font-bold text-[var(--button-primary-text)] no-underline focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)]"
    >
      Nueva entrada
    </Link>
  );
}

// Texto del resultado: el del RF si no hay entradas; si las hay, la página.
function anuncio({ lista, pagina }) {
  if (lista !== ESTADO_LISTA.LISTA) return TEXTO_HISTORIAL[lista];

  return `Página ${pagina.actual} de ${pagina.totalPaginas}`;
}

export function DiaryHistoryPage() {
  const page = useDiaryHistoryPage();
  const estados = useEstadosFiltro();
  const { consulta, rangoInvalido } = page;
  const listo = !rangoInvalido && consulta.estado === 'listo';
  const vacio = listo && consulta.lista === ESTADO_LISTA.VACIO;
  const resultados = useRef(null);

  // El botón se deshabilita al cargar: el foco pasa a la zona de resultados,
  // que sigue montada también si la página falla o llega vacía.
  function irAPagina(numero) {
    resultados.current?.focus();
    page.irAPagina(numero);
  }

  return (
    <section
      aria-labelledby="historial-titulo"
      className="mx-auto flex w-full max-w-[640px] flex-col gap-[var(--space-5)]"
    >
      <h1
        id="historial-titulo"
        className="m-0 text-[length:var(--font-size-2xl)] font-bold text-[var(--text-primary)]"
      >
        Mi diario
      </h1>

      {!vacio && <EnlaceNuevaEntrada />}

      <HistoryFilters
        valores={page.borrador}
        estados={estados}
        rangoInvalido={rangoInvalido}
        hayFiltros={page.hayBorrador}
        onCambiar={page.cambiarFiltro}
        onLimpiar={page.limpiarFiltros}
      />

      <div
        ref={resultados}
        tabIndex={-1}
        role="group"
        aria-labelledby="historial-titulo"
        className="flex flex-col gap-[var(--space-5)]"
      >
        {/* Siempre montada: así se anuncia cada cambio de resultados. */}
        <div role="status" className="text-pretty text-[var(--text-secondary)]">
          {listo && <p className="m-0">{anuncio(consulta)}</p>}
        </div>

        {vacio && <EnlaceNuevaEntrada />}

        {!rangoInvalido && (
          <LoadingRegion
            loading={consulta.estado === 'cargando'}
            label="Cargando el diario"
            skeleton={<SkeletonCard height={200} />}
          >
            {consulta.estado === 'error' && (
              <ApiErrorMessage
                error={consulta.error}
                onRetry={page.reintentar}
              />
            )}

            {listo && consulta.items.length > 0 && (
              <ul
                aria-labelledby="historial-titulo"
                className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0"
              >
                {consulta.items.map((entrada) => (
                  <li key={entrada.id}>
                    <HistoryEntryCard entrada={entrada} />
                  </li>
                ))}
              </ul>
            )}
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
