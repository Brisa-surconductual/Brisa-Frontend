import { ArrowLeft, ArrowRight, Maximize2, Pencil, Route } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { ContenidoAsociadoResumen } from '../../../../components/ContenidoAsociadoResumen/index.js';
import { buscarContenido } from '../../../../services/contenidosAdmin.js';
import { resumenEntradaNodo } from '../../../../services/nodosAdmin.js';
import { describirSalida, papelHoja } from './utils/treeVisual.js';

const BOTON = 'min-h-[44px]';
export const TITULO_PRESENTACION_ID = 'arbol-presentacion-titulo';

function textoRespuesta(nodo) {
  if (nodo.esNodoFinal) return 'No espera respuesta: cierra el flujo.';
  return (
    resumenEntradaNodo(nodo.entrada) ||
    'No requiere respuesta: el estudiante solo pulsa «Continuar».'
  );
}

/*
 * RF-25 · Tarjeta del modo presentación: el detalle de la hoja elegida y
 * los controles del recorrido. No es un diálogo modal: el árbol sigue a la
 * vista y operable. Escape la cierra (como "Ver árbol completo"). El texto
 * del nodo se muestra completo y tal cual (RF-26). Con varias salidas no se
 * elige ninguna por defecto: cada una tiene su propio botón para seguirla.
 */
export function TreePresentationCard({
  nodo,
  huerfano = false,
  opciones = [],
  siguiente = null,
  puedeRetroceder = false,
  canEdit = false,
  contenidos = [],
  tituloRef,
  onSiguiente,
  onElegir,
  onAnterior,
  onEditar,
  onCerrar,
}) {
  if (!nodo) return null;
  const contenido = buscarContenido(nodo.idContenido, contenidos);
  const variasSalidas = opciones.length > 1;

  return (
    <section
      aria-labelledby={TITULO_PRESENTACION_ID}
      className="flex min-w-0 flex-col gap-[var(--space-3)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-md)]"
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') {
          evento.stopPropagation();
          onCerrar?.();
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-[var(--space-2)] text-[length:var(--font-size-xs)]">
        <span className="rounded-[var(--radius-full)] border border-[var(--brand-200)] bg-[var(--brand-50)] px-[var(--space-2)] py-[2px] font-bold text-[var(--brand-800)]">
          {papelHoja(nodo, huerfano)}
        </span>
        <span className="rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-bg)] px-[var(--space-2)] py-[2px] font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">
          Tipo: {nodo.tipoNodo}
        </span>
        {nodo.diaUnidad != null && (
          <span className="font-bold text-[var(--text-secondary)]">
            Día {nodo.diaUnidad} de la unidad
          </span>
        )}
      </div>

      <h3
        id={TITULO_PRESENTACION_ID}
        ref={tituloRef}
        tabIndex={-1}
        className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)] [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-[2.5px] focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-500)]"
      >
        {nodo.etiqueta}
      </h3>

      {/* RF-26: el texto del nodo, completo y tal cual. */}
      <p className="m-0 text-[length:var(--font-size-base)] leading-[var(--line-height-normal)] whitespace-pre-line text-[var(--text-primary)] [overflow-wrap:anywhere]">
        {nodo.texto || 'Sin texto.'}
      </p>

      <dl className="m-0 flex flex-col gap-[var(--space-1)] text-[length:var(--font-size-sm)]">
        <dt className="font-bold text-[var(--text-secondary)]">Respuesta</dt>
        <dd className="m-0 text-[var(--text-primary)]">
          {textoRespuesta(nodo)}
        </dd>
      </dl>

      {nodo.idContenido && <ContenidoAsociadoResumen contenido={contenido} />}

      {huerfano && (
        <p className="m-0 rounded-[var(--radius-lg)] border border-[var(--warning-border)] bg-[var(--warning-bg)] px-[var(--space-3)] py-[var(--space-2)] text-[length:var(--font-size-sm)] text-[var(--warning-text)]">
          Ninguna transición alcanza este nodo desde el nodo inicial.
        </p>
      )}

      {!nodo.esNodoFinal && (
        <div className="flex flex-col gap-[var(--space-2)] border-t border-[var(--surface-border)] pt-[var(--space-3)]">
          <h4 className="m-0 inline-flex items-center gap-[var(--space-1)] text-[length:var(--font-size-sm)] font-bold text-[var(--text-secondary)]">
            <Route size={15} strokeWidth={1.8} aria-hidden="true" />
            Transiciones salientes (en orden de evaluación)
          </h4>

          {opciones.length === 0 ? (
            <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--warning-text)]">
              Este nodo no tiene salidas: el recorrido termina aquí.
            </p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-[var(--space-2)] p-0">
              {opciones.map((opcion) => (
                <li
                  key={opcion.id}
                  className="flex flex-col gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--text-primary)] [overflow-wrap:anywhere]"
                >
                  <span>
                    {describirSalida(opcion)}
                    {opcion.visitado && (
                      <span className="text-[var(--text-secondary)]">
                        {' '}
                        (ya visitado en este recorrido)
                      </span>
                    )}
                  </span>
                  {variasSalidas && (
                    <Button
                      variant="secondary"
                      size="small"
                      className={`${BOTON} self-start`}
                      aria-label={`Seguir la rama: ${describirSalida(opcion)}`}
                      onClick={() => onElegir?.(opcion.destinoId)}
                    >
                      Seguir esta rama
                      <ArrowRight
                        size={15}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          )}

          {variasSalidas && (
            <p className="m-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
              Hay varias salidas: elige cuál seguir.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-[var(--space-2)] border-t border-[var(--surface-border)] pt-[var(--space-3)]">
        <Button
          variant="secondary"
          size="small"
          className={BOTON}
          disabled={!puedeRetroceder}
          onClick={onAnterior}
        >
          <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
          Anterior
        </Button>
        <Button
          size="small"
          className={BOTON}
          disabled={!siguiente}
          aria-label={
            siguiente ? `Siguiente: ${siguiente.destino}` : 'Siguiente'
          }
          onClick={() => siguiente && onSiguiente?.(siguiente.destinoId)}
        >
          Siguiente
          <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
        </Button>
        {canEdit && (
          <Button
            variant="secondary"
            size="small"
            className={BOTON}
            aria-label={`Editar nodo ${nodo.etiqueta}`}
            onClick={() => onEditar?.(nodo)}
          >
            <Pencil size={15} strokeWidth={1.8} aria-hidden="true" />
            Editar nodo
          </Button>
        )}
        <Button
          variant="ghost"
          size="small"
          className={BOTON}
          onClick={onCerrar}
        >
          <Maximize2 size={15} strokeWidth={1.8} aria-hidden="true" />
          Ver árbol completo
        </Button>
      </div>
    </section>
  );
}
