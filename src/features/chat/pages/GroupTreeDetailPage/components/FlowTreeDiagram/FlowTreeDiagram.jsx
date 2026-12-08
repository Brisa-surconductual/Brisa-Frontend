import { useEffect, useMemo, useRef, useState } from 'react';
import { domAnimation, LazyMotion, m, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Flag,
  FlagTriangleRight,
  Leaf,
  Route,
  Scan,
  Unlink,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { ChatAdminNotice } from '../../../../components/ChatAdminNotice/index.js';
import { salidasOrdenadasDeNodo } from '../../../../services/flujosAdmin.js';
import {
  buildTreeLayout,
  CAJA_ALTO,
  CAJA_ANCHO,
  CLASE_RAMA,
  TIPO_RAMA,
} from './buildTreeLayout.js';
import { useLienzoApaisado } from './hooks/useLienzoApaisado.js';
import { useTreeCamera } from './hooks/useTreeCamera.js';
import { useTreePresentation } from './hooks/useTreePresentation.js';
import { TreePresentationCard } from './TreePresentationCard.jsx';
import {
  anuncioHoja,
  describirSalidas,
  grosorRama,
  rotuloHoja,
  textoCompletoRama,
  TIPO_HOJA,
  tipoHoja,
} from './utils/treeVisual.js';

// Patrón de trazo de cada tipo de rama: el color nunca es la única señal
// (la etiqueta de la rama y la leyenda lo dicen en texto).
const TRAZO_RAMA = Object.freeze({
  [TIPO_RAMA.REGLA]: undefined,
  [TIPO_RAMA.POR_DEFECTO]: '7 5',
  [TIPO_RAMA.IMPLICITA]: '2 5',
});

// Hoja: esquinas redondeadas en diagonal.
const FORMA_HOJA =
  'rounded-tl-[var(--radius-2xl)] rounded-br-[var(--radius-2xl)] rounded-tr-[var(--radius-sm)] rounded-bl-[var(--radius-sm)]';

// Cada tipo de hoja: color de superficie, "nervio" lateral e icono. El
// rótulo en texto (rotuloHoja) acompaña siempre al color.
const ESTILO_HOJA = Object.freeze({
  [TIPO_HOJA.INICIAL]: {
    clase:
      'border-[var(--info-border)] border-l-[color:var(--info-text)] bg-[var(--info-bg)]',
    rotulo: 'text-[var(--info-text)]',
    Icono: Flag,
  },
  [TIPO_HOJA.FINAL]: {
    clase:
      'border-[var(--success-border)] border-l-[color:var(--success-text)] bg-[var(--success-bg)]',
    rotulo: 'text-[var(--success-text)]',
    Icono: FlagTriangleRight,
  },
  [TIPO_HOJA.HUERFANO]: {
    clase:
      'border-dashed border-[var(--warning-border)] border-l-[color:var(--warning-text)] bg-[var(--warning-bg)]',
    rotulo: 'text-[var(--warning-text)]',
    Icono: Unlink,
  },
  [TIPO_HOJA.INTERMEDIO]: {
    clase:
      'border-[var(--surface-border)] border-l-[color:var(--brand-500)] bg-[var(--surface-card)] hover:border-[var(--brand-400)]',
    rotulo: 'text-[var(--text-secondary)]',
    Icono: Leaf,
  },
});

// Atenuación del modo presentación: sin opacidad sobre el texto (el
// contraste AA se conserva); se apagan la superficie, el borde y la sombra.
const HOJA_ATENUADA =
  'border-[var(--surface-border)]! bg-[var(--surface-bg)]! shadow-none!';

// Crecimiento desde la raíz: una sola vez, escalonado por fila y acotado.
const retrasoFila = (fila) => Math.min((fila ?? 0) * 0.08, 0.8);

function Leyenda() {
  const muestra = (dash) => (
    <svg width="28" height="8" aria-hidden="true">
      <line
        x1="0"
        y1="4"
        x2="28"
        y2="4"
        stroke="var(--brand-500)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={dash}
      />
    </svg>
  );
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-[var(--space-4)] gap-y-[var(--space-1)] p-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
      <li className="inline-flex items-center gap-[var(--space-1)]">
        {muestra(undefined)} Rama con regla (en orden de evaluación)
      </li>
      <li className="inline-flex items-center gap-[var(--space-1)]">
        {muestra('7 5')} Cualquier otra respuesta
      </li>
      <li className="inline-flex items-center gap-[var(--space-1)]">
        {muestra('2 5')} Automática (siguiente por orden)
      </li>
      <li className="inline-flex items-center gap-[var(--space-1)]">
        <svg width="28" height="10" aria-hidden="true">
          <circle cx="4" cy="5" r="3.5" fill="var(--brand-500)" />
          <path
            d="M 4 5 L 22 5"
            stroke="var(--brand-500)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M 21 1 L 28 5 L 21 9 z" fill="var(--brand-500)" />
        </svg>
        Retorno o ciclo: rodea el árbol por un lateral (● origen, ▸ destino)
      </li>
      <li className="inline-flex items-center gap-[var(--space-1)]">
        Ramas más gruesas cerca del nodo inicial
      </li>
    </ul>
  );
}

function ControlesCamara({ camara, idViewport }) {
  const clase = 'min-h-[44px]';
  return (
    <div
      role="group"
      aria-label="Controles del lienzo"
      className="flex flex-wrap gap-[var(--space-2)]"
    >
      <Button
        variant="secondary"
        size="small"
        className={clase}
        aria-controls={idViewport}
        disabled={!camara.puedeAcercar}
        onClick={camara.acercar}
      >
        <ZoomIn size={16} strokeWidth={1.8} aria-hidden="true" />
        Acercar
      </Button>
      <Button
        variant="secondary"
        size="small"
        className={clase}
        aria-controls={idViewport}
        disabled={!camara.puedeAlejar}
        onClick={camara.alejar}
      >
        <ZoomOut size={16} strokeWidth={1.8} aria-hidden="true" />
        Alejar
      </Button>
      <Button
        variant="secondary"
        size="small"
        className={clase}
        aria-controls={idViewport}
        onClick={() => camara.encuadrar()}
      >
        <Scan size={16} strokeWidth={1.8} aria-hidden="true" />
        Encuadrar
      </Button>
    </div>
  );
}

const ID_VIEWPORT = 'arbol-flujo-lienzo';
// Referencia estable: un arreglo nuevo en cada render invalidaría el layout.
const SIN_TRANSICIONES = Object.freeze([]);
const SIN_CONTENIDOS = Object.freeze([]);

/*
 * RF-25 · Flujo del árbol: cada nodo es una hoja y cada transición una
 * rama, con la raíz (nodo inicial) arriba y el nodo final abajo según
 * `buildTreeLayout` (no se recalcula al mover la cámara).
 *
 * Interacción (documentada también en pantalla):
 * - Teclado: Tab recorre las hojas en el orden del flujo; Enter o Espacio
 *   abren su detalle. Enfocar una hoja la trae a la vista y despliega la
 *   regla completa de sus ramas. Escape cierra el detalle.
 * - Puntero: arrastrar el lienzo lo desplaza (un arrastre no selecciona
 *   hojas). La rueda no se intercepta: la página se desplaza normal.
 * - Acercar, Alejar y Encuadrar sirven también en pantallas táctiles.
 * Seleccionar una hoja la centra y abre su tarjeta (modo presentación);
 * "Siguiente"/"Anterior" recorren las transiciones reales del flujo.
 */
function ArbolInteractivo({
  nodos,
  transiciones,
  contenidos,
  canEdit,
  onEditNodo,
}) {
  const reducirMovimiento = useReducedMotion() === true;
  const proporcion = useLienzoApaisado();
  const layout = useMemo(
    () => buildTreeLayout(nodos, transiciones, { proporcion }),
    [nodos, transiciones, proporcion],
  );
  const ancho = Math.max(layout.ancho, CAJA_ANCHO);
  const alto = Math.max(layout.alto, CAJA_ALTO);
  const contenido = useMemo(() => ({ ancho, alto }), [ancho, alto]);

  const cajaDe = useMemo(
    () =>
      new Map(
        layout.cajas.map((caja) => [
          caja.nodo.id,
          { ...caja, ancho: CAJA_ANCHO, alto: CAJA_ALTO },
        ]),
      ),
    [layout],
  );
  const ordenDeTransicion = useMemo(
    () => new Map(transiciones.map((t) => [t.id, t.ordenEvaluacion])),
    [transiciones],
  );
  // Descripción accesible de las salidas de cada hoja (una vez por árbol).
  const descripcionDe = useMemo(
    () =>
      new Map(
        nodos.map((nodo) => [
          nodo.id,
          describirSalidas(
            salidasOrdenadasDeNodo(nodo, nodos, transiciones),
            nodo,
          ),
        ]),
      ),
    [nodos, transiciones],
  );

  const {
    viewportRef,
    estilo: estiloCamara,
    manejadores,
    ...camara
  } = useTreeCamera({ contenido, reducirMovimiento });
  const presentacion = useTreePresentation({ nodos, transiciones });
  const seleccionado = presentacion.nodo;
  const [focoId, setFocoId] = useState(null);
  // Hoja bajo el puntero: despliega sus etiquetas aunque alguna quede tapada
  // por otra hoja (el layout puede ubicar el punto medio de una rama encima).
  const [punteroId, setPunteroId] = useState(null);

  const botones = useRef(new Map());
  const tituloRef = useRef(null);
  const anterior = useRef(null);

  // Abrir/avanzar centra la hoja y lleva el foco a la tarjeta; cerrar
  // vuelve al encuadre general y devuelve el foco a la hoja que se veía.
  useEffect(() => {
    const id = seleccionado?.id ?? null;
    if (id) {
      camara.centrarEn(cajaDe.get(id));
      tituloRef.current?.focus({ preventScroll: true });
    } else if (anterior.current) {
      camara.encuadrar();
      botones.current.get(anterior.current)?.focus({ preventScroll: true });
    }
    anterior.current = id;
    // La cámara solo reacciona a cambios de hoja, no a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccionado?.id]);

  const enRuta = new Set(presentacion.historial);
  const destinosActuales = new Set(
    presentacion.opciones.map((opcion) => opcion.destinoId),
  );
  const tramos = new Set(
    presentacion.historial
      .slice(1)
      .map((id, i) => `${presentacion.historial[i]}→${id}`),
  );
  // Datos de dibujo de cada rama.
  const ramas = layout.aristas.map((arista) => {
    const filaOrigen = cajaDe.get(arista.origenId)?.fila;
    const activa =
      !seleccionado ||
      arista.origenId === seleccionado.id ||
      tramos.has(`${arista.origenId}→${arista.destinoId}`);
    return {
      id: arista.id,
      d: arista.d,
      retorno: arista.clase === CLASE_RAMA.RETORNO,
      guiones: TRAZO_RAMA[arista.tipo],
      solida: TRAZO_RAMA[arista.tipo] === undefined,
      opacidad: activa ? 1 : 0.35,
      retraso: reducirMovimiento ? 0 : retrasoFila(filaOrigen),
      duracion: reducirMovimiento ? 0 : 0.5,
      trazo: {
        fill: 'none',
        stroke:
          activa && seleccionado ? 'var(--brand-600)' : 'var(--brand-500)',
        strokeWidth: grosorRama(filaOrigen),
        strokeLinecap: 'round',
      },
    };
  });
  const huerfanoSeleccionado = seleccionado
    ? Boolean(cajaDe.get(seleccionado.id)?.huerfano)
    : false;

  return (
    <>
      <p className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
        Recorre las hojas con Tab y abre su detalle con Enter o Espacio.
        Arrastra el lienzo para desplazarte y usa Acercar, Alejar o Encuadrar.
      </p>

      <Leyenda />

      {layout.hayHuerfanos && (
        <ChatAdminNotice tone="warning" icon={AlertTriangle} role="status">
          Los nodos marcados «Sin conexión» (en naranja, con borde punteado) no
          tienen ninguna transición que los alcance desde el nodo inicial. El
          flujo no se podrá publicar mientras sigan así.
        </ChatAdminNotice>
      )}

      <div
        className={`grid gap-[var(--space-4)] ${
          seleccionado ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]' : ''
        }`}
      >
        <div className="flex min-w-0 flex-col gap-[var(--space-2)]">
          <ControlesCamara camara={camara} idViewport={ID_VIEWPORT} />

          <div
            id={ID_VIEWPORT}
            ref={viewportRef}
            role="group"
            aria-label="Lienzo del árbol. Arrástralo para desplazarte."
            className="relative h-[55vh] max-h-[640px] min-h-[320px] cursor-grab touch-none overflow-hidden rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-bg)] select-none active:cursor-grabbing md:h-[560px]"
            {...manejadores}
          >
            <m.div
              className="absolute top-0 left-0 origin-top-left will-change-transform"
              style={{
                x: estiloCamara.x,
                y: estiloCamara.y,
                scale: estiloCamara.scale,
                width: ancho,
                height: alto,
              }}
            >
              <svg
                className="pointer-events-none absolute inset-0 overflow-visible"
                width={ancho}
                height={alto}
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="flecha-transicion"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerUnits="userSpaceOnUse"
                    markerWidth="11"
                    markerHeight="11"
                    orient="auto-start-reverse"
                  >
                    <path d="M0,0 L10,5 L0,10 z" fill="var(--brand-500)" />
                  </marker>
                  <marker
                    id="origen-retorno"
                    viewBox="0 0 10 10"
                    refX="5"
                    refY="5"
                    markerUnits="userSpaceOnUse"
                    markerWidth="9"
                    markerHeight="9"
                  >
                    <circle cx="5" cy="5" r="4" fill="var(--brand-500)" />
                  </marker>
                </defs>

                {/* Cada rama es un único trazo continuo de su hoja de origen a
                    la de destino: el layout lo enruta por los pasillos entre
                    filas y por carriles laterales (retornos), sin pasar por
                    ninguna hoja. Un retorno marca su origen con un punto. */}
                {ramas.map((rama) => (
                  <m.path
                    key={rama.id}
                    data-rama={rama.id}
                    d={rama.d}
                    {...rama.trazo}
                    strokeDasharray={rama.guiones}
                    markerStart={
                      rama.retorno ? 'url(#origen-retorno)' : undefined
                    }
                    markerEnd="url(#flecha-transicion)"
                    initial={
                      reducirMovimiento
                        ? false
                        : rama.solida
                          ? { pathLength: 0, opacity: 0 }
                          : { opacity: 0 }
                    }
                    animate={
                      rama.solida
                        ? { pathLength: 1, opacity: rama.opacidad }
                        : { opacity: rama.opacidad }
                    }
                    transition={{
                      duration: rama.duracion,
                      delay: rama.retraso,
                    }}
                  />
                ))}
              </svg>

              {layout.zonaHuerfanos && (
                <p
                  aria-hidden="true"
                  className="absolute m-0 inline-flex items-center gap-[var(--space-1)] border-t-2 border-dashed border-[var(--warning-border)] pt-[var(--space-1)] text-[length:var(--font-size-xs)] font-bold text-[var(--warning-text)]"
                  style={{
                    left: layout.zonaHuerfanos.x,
                    top: layout.zonaHuerfanos.y,
                    width: Math.max(layout.zonaHuerfanos.ancho, CAJA_ANCHO),
                  }}
                >
                  <Unlink size={13} strokeWidth={2} aria-hidden="true" />
                  Nodos sin conexión
                </p>
              )}

              {/* Etiquetas discretas; la regla completa se despliega al pasar
                  el puntero sobre la etiqueta o sobre su hoja de origen, o al
                  enfocar esa hoja con el teclado. Desplegada no intercepta el
                  puntero, así que nunca tapa el clic de una hoja. Con
                  una hoja seleccionada, la tarjeta ya lista sus reglas
                  completas. Para lectores de pantalla la regla va en la
                  descripción de la hoja. */}
              {layout.aristas.map((arista) => {
                const completa = textoCompletoRama(
                  arista,
                  ordenDeTransicion.get(arista.id),
                );
                const desplegada =
                  arista.origenId === focoId || arista.origenId === punteroId;
                return (
                  <span
                    key={`etiqueta-${arista.id}`}
                    aria-hidden="true"
                    title={completa}
                    data-desplegada={desplegada || undefined}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-full)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-[var(--space-2)] py-[1px] text-[length:var(--font-size-xs)] text-[var(--text-secondary)] shadow-[var(--shadow-sm)] hover:z-10 data-[desplegada]:pointer-events-none data-[desplegada]:z-10 data-[desplegada]:border-[var(--brand-300)] data-[desplegada]:text-[var(--text-primary)]"
                    style={{ left: arista.lx, top: arista.ly }}
                  >
                    <span className="block max-w-[110px] truncate whitespace-nowrap group-hover:hidden group-data-[desplegada]:hidden">
                      {arista.etiqueta}
                    </span>
                    <span className="hidden w-max max-w-[240px] whitespace-normal group-hover:block group-data-[desplegada]:block">
                      {completa}
                    </span>
                  </span>
                );
              })}

              {layout.cajas.map(({ nodo, x, y, fila, huerfano }) => {
                const tipo = tipoHoja(nodo, huerfano);
                const estilo = ESTILO_HOJA[tipo];
                const Icono = estilo.Icono;
                const esSeleccionada = seleccionado?.id === nodo.id;
                const atenuada =
                  Boolean(seleccionado) &&
                  !enRuta.has(nodo.id) &&
                  !destinosActuales.has(nodo.id);
                const idDescripcion = `hoja-${nodo.id}-salidas`;
                return (
                  <m.button
                    key={nodo.id}
                    ref={(elemento) => {
                      if (elemento) botones.current.set(nodo.id, elemento);
                      else botones.current.delete(nodo.id);
                    }}
                    type="button"
                    aria-label={`${rotuloHoja(nodo, huerfano)}${nodo.diaUnidad != null ? `, día ${nodo.diaUnidad}` : ''}: ${nodo.etiqueta}. Ver detalle`}
                    aria-describedby={idDescripcion}
                    aria-current={esSeleccionada ? 'true' : undefined}
                    onClick={() => presentacion.seleccionar(nodo.id)}
                    onFocus={(evento) => {
                      // Solo con teclado: con el puntero, mover la cámara o
                      // desplegar etiquetas entre mousedown y mouseup sacaría
                      // la hoja de debajo del cursor y el clic se perdería (al
                      // seleccionarla ya se centra).
                      if (evento.currentTarget.matches?.(':focus-visible')) {
                        setFocoId(nodo.id);
                        camara.mostrarCaja(cajaDe.get(nodo.id));
                      }
                    }}
                    onBlur={() => setFocoId(null)}
                    // Solo puntero fino y sin botón pulsado: durante un
                    // arrastre no hay renders, y en táctil no hay hover.
                    onPointerEnter={(evento) => {
                      if (
                        evento.pointerType !== 'touch' &&
                        evento.buttons === 0
                      ) {
                        setPunteroId(nodo.id);
                      }
                    }}
                    onPointerLeave={() =>
                      setPunteroId((actual) =>
                        actual === nodo.id ? null : actual,
                      )
                    }
                    initial={
                      reducirMovimiento ? false : { opacity: 0, scale: 0.9 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: reducirMovimiento ? 0 : 0.35,
                      delay: reducirMovimiento ? 0 : retrasoFila(fila),
                    }}
                    className={`absolute flex flex-col items-start justify-center gap-[2px] overflow-hidden border-[1.5px] border-l-[5px] px-[var(--space-3)] py-[var(--space-2)] text-left shadow-[var(--shadow-sm)] transition-[box-shadow,border-color,background-color] duration-150 hover:shadow-[var(--shadow-md)] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[var(--brand-500)] motion-reduce:transition-none ${FORMA_HOJA} ${estilo.clase} ${
                      atenuada ? HOJA_ATENUADA : ''
                    } ${
                      esSeleccionada
                        ? 'shadow-[var(--shadow-lg)] ring-[3px] ring-[var(--brand-500)] ring-offset-2 ring-offset-[var(--surface-bg)]'
                        : ''
                    }`}
                    style={{
                      left: x,
                      top: y,
                      width: CAJA_ANCHO,
                      height: CAJA_ALTO,
                    }}
                  >
                    <span
                      className={`inline-flex items-center gap-[var(--space-1)] text-[length:var(--font-size-xs)] font-bold ${estilo.rotulo}`}
                    >
                      <Icono size={13} strokeWidth={2} aria-hidden="true" />
                      {rotuloHoja(nodo, huerfano)}
                      {nodo.diaUnidad != null && ` · Día ${nodo.diaUnidad}`}
                    </span>
                    <span className="w-full truncate text-[length:var(--font-size-sm)] font-semibold text-[var(--text-primary)]">
                      {nodo.etiqueta}
                    </span>
                    <span id={idDescripcion} className="sr-only">
                      {descripcionDe.get(nodo.id)}
                    </span>
                  </m.button>
                );
              })}
            </m.div>
          </div>
        </div>

        {seleccionado && (
          <TreePresentationCard
            nodo={seleccionado}
            huerfano={huerfanoSeleccionado}
            opciones={presentacion.opciones}
            siguiente={presentacion.siguiente}
            puedeRetroceder={presentacion.puedeRetroceder}
            canEdit={canEdit}
            contenidos={contenidos}
            tituloRef={tituloRef}
            onSiguiente={presentacion.avanzar}
            onElegir={presentacion.avanzar}
            onAnterior={presentacion.retroceder}
            onEditar={onEditNodo}
            onCerrar={presentacion.cerrar}
          />
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {anuncioHoja(seleccionado, huerfanoSeleccionado, presentacion.opciones)}
      </p>
    </>
  );
}

export function FlowTreeDiagram({
  nodos,
  transiciones,
  contenidos = SIN_CONTENIDOS,
  canEdit = false,
  onEditNodo,
}) {
  return (
    <section
      aria-labelledby="arbol-flujo-titulo"
      className="flex flex-col gap-[var(--space-3)]"
    >
      <h2
        id="arbol-flujo-titulo"
        className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        Flujo del árbol
      </h2>

      {!nodos || nodos.length === 0 ? (
        <ChatAdminNotice tone="neutral" icon={Route}>
          Este flujo aún no tiene nodos.
        </ChatAdminNotice>
      ) : (
        <LazyMotion features={domAnimation} strict>
          <ArbolInteractivo
            nodos={nodos}
            transiciones={transiciones ?? SIN_TRANSICIONES}
            contenidos={contenidos}
            canEdit={canEdit}
            onEditNodo={onEditNodo}
          />
        </LazyMotion>
      )}
    </section>
  );
}
