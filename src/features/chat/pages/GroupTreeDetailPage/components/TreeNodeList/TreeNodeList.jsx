import {
  Flag,
  FlagTriangleRight,
  HelpCircle,
  MessageSquare,
  Pencil,
  UserRound,
  Tags,
} from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { ChatAdminNotice } from '../../../../components/ChatAdminNotice/index.js';
import { ContenidoAsociadoResumen } from '../../../../components/ContenidoAsociadoResumen/index.js';
import { buscarContenido } from '../../../../services/contenidosAdmin.js';
import { salidasOrdenadasDeNodo } from '../../../../services/flujosAdmin.js';
import {
  resumenCapturaPerfil,
  resumenEntradaNodo,
  variableDesdeContenido,
} from '../../../../services/nodosAdmin.js';
import { variablePorCodigo } from '../../../../services/taxonomiaVariables.js';
import { agruparPorDia } from '../../../../services/unidadesAdmin.js';

const CHIP =
  'inline-flex items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)]';

/*
 * Nodos del flujo, con el inicial al principio. Solo lectura: el texto
 * se muestra tal cual lo definió el equipo de psicología. Cuando un nodo
 * tiene contenido asociado (RF-25), se muestra su nombre y su unidad
 * temporal a partir del catálogo `contenidos` (cronograma, unidad y fechas). Cuando el nodo
 * espera una respuesta (PR4), se muestra de qué tipo; sin ese dato, el
 * nodo es informativo (el estudiante solo confirma "Continuar").
 * RF-25: cada tarjeta lista sus salidas en el orden en que el motor las
 * evalúa ("cualquier otra respuesta" siempre al final).
 * Con `agruparPorUnidad` los nodos se separan por día de la unidad.
 */
export function TreeNodeList({
  nodos,
  transiciones = [],
  canEdit = false,
  onEdit,
  contenidos = [],
  variables = [],
  agruparPorUnidad = false,
  unidad = null,
}) {
  const grupos = agruparPorUnidad
    ? agruparPorDia(nodos, unidad)
    : [{ dia: null, titulo: '', nodos }];

  return (
    <section
      aria-labelledby="nodos-titulo"
      className="flex flex-col gap-[var(--space-3)]"
    >
      <h2
        id="nodos-titulo"
        className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        Nodos
        <span className="ml-[var(--space-2)] text-[length:var(--font-size-sm)] font-semibold text-[var(--text-secondary)] tabular-nums">
          ({nodos.length})
        </span>
      </h2>

      {nodos.length === 0 ? (
        <ChatAdminNotice tone="neutral" icon={MessageSquare}>
          Este flujo aún no tiene nodos.
        </ChatAdminNotice>
      ) : (
        grupos.map((grupo) => (
          <div
            key={grupo.titulo}
            className="flex flex-col gap-[var(--space-3)]"
          >
            {grupo.titulo && (
              <h3 className="m-0 mt-[var(--space-2)] text-[length:var(--font-size-md)] font-bold text-[var(--text-primary)]">
                {grupo.titulo}
              </h3>
            )}
            <ol className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
              {grupo.nodos.map((nodo) => {
                // RF-25/RF-24: contenido del nodo y dónde está programado.
                const contenidoAsociado = buscarContenido(
                  nodo.idContenido,
                  contenidos,
                );
                const respuesta = resumenEntradaNodo(nodo.entrada);
                const captura = resumenCapturaPerfil(nodo.contenido);
                // RF-30B: variable taxonómica que etiqueta la respuesta.
                const codigoVariable = variableDesdeContenido(nodo.contenido);
                const variable = variablePorCodigo(variables, codigoVariable);
                const salidas = salidasOrdenadasDeNodo(
                  nodo,
                  nodos,
                  transiciones,
                );

                return (
                  <li
                    key={nodo.id}
                    className="flex flex-col gap-[var(--space-2)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]"
                  >
                    <div className="flex flex-wrap items-center gap-[var(--space-2)]">
                      <span className="rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-bg)] px-[var(--space-2)] py-[2px] font-[var(--font-mono)] text-[length:var(--font-size-xs)] font-semibold text-[var(--text-secondary)]">
                        {nodo.tipoNodo}
                      </span>

                      {nodo.esNodoInicial && (
                        <span className="inline-flex items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border border-[var(--info-border)] bg-[var(--info-bg)] px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] font-bold text-[var(--info-text)]">
                          <Flag size={13} strokeWidth={2} aria-hidden="true" />
                          Nodo inicial
                        </span>
                      )}

                      {nodo.esNodoFinal && (
                        <span
                          className={`${CHIP} border-[var(--success-border)] bg-[var(--success-bg)] font-bold text-[var(--success-text)]`}
                        >
                          <FlagTriangleRight
                            size={13}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          Nodo final
                        </span>
                      )}

                      {captura && (
                        <span
                          className={`${CHIP} border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--text-secondary)]`}
                        >
                          <UserRound
                            size={13}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          Captura: {captura}
                        </span>
                      )}

                      {codigoVariable && (
                        <span
                          className={`${CHIP} border-[var(--glass-border)] bg-[var(--glass-bg)] text-[var(--text-primary)] backdrop-blur-[var(--glass-blur)]`}
                        >
                          <Tags
                            size={13}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          Variable: {variable?.nombre ?? codigoVariable}
                          {variable?.habilitada === false && ' (deshabilitada)'}
                        </span>
                      )}

                      {nodo.orden !== null && (
                        <span className="text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
                          Orden {nodo.orden}
                        </span>
                      )}
                      {respuesta && (
                        <span className="inline-flex items-center gap-[var(--space-1)] rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-bg)] px-[var(--space-2)] py-[2px] text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
                          <HelpCircle
                            size={13}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          Respuesta: {respuesta}
                        </span>
                      )}

                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="small"
                          className="ml-auto"
                          aria-label={`Editar ${nodo.etiqueta}`}
                          onClick={() => onEdit(nodo)}
                        >
                          <Pencil
                            size={14}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                          Editar
                        </Button>
                      )}
                    </div>

                    <p className="m-0 text-[length:var(--font-size-base)] leading-[var(--line-height-normal)] [overflow-wrap:anywhere] whitespace-pre-line text-[var(--text-primary)]">
                      {nodo.texto || 'Sin texto.'}
                    </p>

                    {/* RF-25/RF-24: contenido, unidades y cronogramas, rotulados. */}
                    {nodo.idContenido && (
                      <ContenidoAsociadoResumen contenido={contenidoAsociado} />
                    )}

                    {!nodo.esNodoFinal && (
                      <div className="flex flex-col gap-[var(--space-1)] border-t border-[var(--surface-border)] pt-[var(--space-2)]">
                        <p className="m-0 text-[length:var(--font-size-xs)] font-bold text-[var(--text-secondary)]">
                          Orden de evaluación de transiciones
                        </p>
                        {salidas.length === 0 ? (
                          <p className="m-0 text-[length:var(--font-size-xs)] text-[var(--warning-text)]">
                            Sin transiciones de salida.
                          </p>
                        ) : (
                          <ol className="m-0 flex list-none flex-col gap-[2px] p-0 text-[length:var(--font-size-xs)] text-[var(--text-primary)]">
                            {salidas.map((salida) => (
                              <li
                                key={salida.id}
                                className="[overflow-wrap:anywhere]"
                              >
                                <span className="font-bold tabular-nums">
                                  {salida.esPorDefecto
                                    ? 'Por defecto'
                                    : salida.esImplicita
                                      ? 'Automática'
                                      : `${salida.orden}.`}
                                </span>{' '}
                                {salida.esImplicita ? '' : `${salida.regla} `}→{' '}
                                {salida.destino}
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}
