// RF-25: "Flujo del árbol". Cada nodo es una hoja y cada transición una
// rama. El layout se calcula en tres pasos puros (ver ./layout):
//   1. treeGraph: ramas reales, alcance desde el nodo inicial, grupos sin
//      conexión, ramas de retorno (ciclos) y niveles. Nunca se usa `orden`
//      para navegar; nunca se inventa ni se elimina una rama.
//   2. treeHierarchy: orden de cada fila (mínimos cruces) y posiciones.
//   3. treeRouting: trazado de cada rama esquivando las hojas y ubicación
//      de sus etiquetas.
// El nodo inicial queda arriba y el final abajo, en su propia fila. Los nodos
// que ninguna rama alcanza desde el inicial quedan "sin conexión" (igual que
// lo detecta el backend al publicar, RF-25 GRAFO_INVALIDO), en una zona
// propia y organizados por grupos conectados entre sí.
import { muestrearTrazado, medidaEtiqueta } from './layout/treeGeometry.js';
import { analizarGrafo, CLASE_RAMA, TIPO_RAMA } from './layout/treeGraph.js';
import { organizarGrupo } from './layout/treeHierarchy.js';
import { enrutarRamas, ubicarEtiquetas } from './layout/treeRouting.js';

export { CLASE_RAMA, TIPO_RAMA };

export const CAJA_ANCHO = 184;
export const CAJA_ALTO = 68;
export const ESPACIO_X = 56;
// Pasillo entre filas: curvas, pistas de los retornos y etiquetas.
export const ESPACIO_Y = 104;
// Zona "sin conexión": aire sobre su rótulo, rótulo y aire hasta sus hojas.
export const ZONA_AIRE_ARRIBA = 72;
export const ZONA_ROTULO = 24;
export const ZONA_AIRE_ABAJO = 64;
export const SEPARACION_GRUPOS = 96;
// Pasillo entre el árbol y la zona sin conexión cuando va a su derecha
// (por él suben los carriles de las ramas que entran al árbol).
export const SEPARACION_ZONA = 160;
const MARGEN_DIBUJO = 8;

const MEDIDAS = Object.freeze({
  anchoHoja: CAJA_ANCHO,
  separacionHojas: ESPACIO_X,
  separacionPaso: 22,
  separacionPasoHaz: 64,
  separacionHojaPaso: 30,
});

const redondear = (valor) => Math.round(valor * 10) / 10;

// Traslada un trazado con comandos absolutos (pares x, y).
function desplazarTrazado(d, dx, dy) {
  let k = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    const valor = Number(n) + (k % 2 === 0 ? dx : dy);
    k += 1;
    return String(redondear(valor));
  });
}

/**
 * @returns {{
 *   cajas: Array<{ nodo: object, fila: number, columna: number, x: number, y: number, huerfano: boolean }>,
 *   aristas: Array<{ id: string, origenId: string, destinoId: string, tipo: string, clase: string, etiqueta: string, titulo: string, x1: number, y1: number, x2: number, y2: number, d: string, lx: number, ly: number }>,
 *   ancho: number,
 *   alto: number,
 *   hayHuerfanos: boolean,
 *   zonaHuerfanos: { x: number, y: number, ancho: number } | null,
 * }}
 * `proporcion` (ancho / alto del lienzo) solo decide dónde va la zona sin
 * conexión: debajo del árbol o a su derecha.
 */
export function buildTreeLayout(
  nodos,
  transiciones,
  { proporcion = 16 / 9 } = {},
) {
  if (!nodos || nodos.length === 0) {
    return {
      cajas: [],
      aristas: [],
      ancho: 0,
      alto: 0,
      hayHuerfanos: false,
      zonaHuerfanos: null,
    };
  }
  const { ramas, grupos, claseDe, huerfanos } = analizarGrafo(
    nodos,
    transiciones ?? [],
  );
  const conClase = ramas.map((r) => ({ ...r, clase: claseDe.get(r.id) }));
  const pasoFila = CAJA_ALTO + ESPACIO_Y;

  // Cada grupo se organiza por separado.
  const organizados = grupos.map((grupo) => ({
    grupo,
    org: organizarGrupo(
      grupo,
      conClase.filter(
        (r) => r.clase === CLASE_RAMA.DIRECTA && grupo.nivel.has(r.origenId),
      ),
      MEDIDAS,
    ),
  }));
  const altoDe = (niveles) => niveles * pasoFila - ESPACIO_Y;
  const principal = organizados.find((o) => o.grupo.principal) ?? null;
  const sueltos = organizados.filter((o) => !o.grupo.principal);
  const filasPrincipal = principal?.org.niveles ?? 0;

  // Zona sin conexión: debajo del árbol o a su derecha, lo que mejor encaje
  // en la proporción del lienzo (ancho / alto). A la derecha comparte la rejilla de filas
  // del árbol, así los pasillos entre filas siguen libres de hojas.
  let zona = null;
  if (sueltos.length > 0) {
    const anchoZona =
      sueltos.reduce((s, o) => s + o.org.ancho, 0) +
      SEPARACION_GRUPOS * (sueltos.length - 1);
    const altoZona = altoDe(Math.max(...sueltos.map((o) => o.org.niveles)));
    const cabecera = ZONA_ROTULO + ZONA_AIRE_ABAJO;
    if (!principal) {
      zona = { x: 0, yRotulo: 0, y0: cabecera, ancho: anchoZona };
    } else {
      const anchoArbol = principal.org.ancho;
      const altoArbol = altoDe(filasPrincipal);
      const encaje = (ancho, alto) => Math.min(proporcion / ancho, 1 / alto);
      const debajo = encaje(
        Math.max(anchoArbol, anchoZona),
        altoArbol + ZONA_AIRE_ARRIBA + cabecera + altoZona,
      );
      const derecha = encaje(
        anchoArbol + SEPARACION_ZONA + anchoZona,
        Math.max(altoArbol, altoZona) + cabecera,
      );
      zona =
        derecha > debajo
          ? {
              x: anchoArbol + SEPARACION_ZONA,
              yRotulo: -cabecera,
              y0: 0,
              ancho: anchoZona,
            }
          : {
              x: 0,
              yRotulo: altoArbol + ZONA_AIRE_ARRIBA,
              y0: altoArbol + ZONA_AIRE_ARRIBA + cabecera,
              ancho: anchoZona,
            };
    }
  }

  const esquina = new Map();
  const filaDe = new Map();
  const columnaDe = new Map();
  const pasos = new Map();
  let xSuelto = zona?.x ?? 0;
  for (const { grupo, org } of organizados) {
    const x0 = grupo.principal ? 0 : xSuelto;
    const y0 = grupo.principal ? 0 : zona.y0;
    const filaBase = grupo.principal ? 0 : filasPrincipal;
    if (!grupo.principal) xSuelto += org.ancho + SEPARACION_GRUPOS;
    for (const nodo of grupo.nodos) {
      const nivel = grupo.nivel.get(nodo.id);
      esquina.set(nodo.id, {
        x: x0 + org.centro.get(nodo.id) - CAJA_ANCHO / 2,
        y: y0 + nivel * pasoFila,
      });
      filaDe.set(nodo.id, filaBase + nivel);
      columnaDe.set(nodo.id, org.columna.get(nodo.id));
    }
    for (const [ramaId, cadena] of org.cadenas) {
      pasos.set(
        ramaId,
        cadena.slice(1, -1).map((id) => {
          const nivel = Number(id.slice(id.lastIndexOf(':') + 1));
          const arriba = y0 + nivel * pasoFila;
          return {
            x: x0 + org.centro.get(id),
            arriba,
            abajo: arriba + CAJA_ALTO,
          };
        }),
      );
    }
  }
  const zonaHuerfanos = zona
    ? { x: zona.x, y: zona.yRotulo, ancho: zona.ancho }
    : null;

  const hoja = { ancho: CAJA_ANCHO, alto: CAJA_ALTO };
  const rotulo = zonaHuerfanos
    ? [
        {
          x: zonaHuerfanos.x,
          y: zonaHuerfanos.y,
          ancho: Math.max(zonaHuerfanos.ancho, 200),
          alto: ZONA_ROTULO,
        },
      ]
    : [];
  const rutas = enrutarRamas({
    ramas: conClase,
    cajas: esquina,
    pasos,
    hoja,
    obstaculos: rotulo,
  });
  const rectsHojas = [
    ...[...esquina.values()].map((c) => ({ ...c, ...hoja })),
    ...rotulo,
  ];
  const etiquetas = ubicarEtiquetas(conClase, rutas, rectsHojas);

  // Encuadre: todo (hojas, carriles, etiquetas) desde (0, 0).
  const puntos = [
    ...rectsHojas.flatMap((r) => [r, { x: r.x + r.ancho, y: r.y + r.alto }]),
    ...[...rutas.values()].flatMap((r) => muestrearTrazado(r.d)),
    ...conClase.flatMap((r) => {
      const e = etiquetas.get(r.id);
      if (!e) return [];
      const { ancho, alto } = medidaEtiqueta(r.etiqueta);
      return [
        { x: e.lx - ancho / 2, y: e.ly - alto / 2 },
        { x: e.lx + ancho / 2, y: e.ly + alto / 2 },
      ];
    }),
  ];
  const minX = Math.min(...puntos.map((p) => p.x)) - MARGEN_DIBUJO;
  const minY = Math.min(...puntos.map((p) => p.y)) - MARGEN_DIBUJO;
  const maxX = Math.max(...puntos.map((p) => p.x)) + MARGEN_DIBUJO;
  const maxY = Math.max(...puntos.map((p) => p.y)) + MARGEN_DIBUJO;
  const dx = -minX;
  const dy = -minY;

  const cajas = nodos.map((nodo) => ({
    nodo,
    fila: filaDe.get(nodo.id),
    columna: columnaDe.get(nodo.id),
    x: esquina.get(nodo.id).x + dx,
    y: esquina.get(nodo.id).y + dy,
    huerfano: huerfanos.has(nodo.id),
  }));

  const aristas = conClase.map((rama) => {
    const ruta = rutas.get(rama.id);
    const etiqueta = etiquetas.get(rama.id) ?? {
      lx: (ruta.x1 + ruta.x2) / 2,
      ly: (ruta.y1 + ruta.y2) / 2,
    };
    return {
      ...rama,
      x1: redondear(ruta.x1 + dx),
      y1: redondear(ruta.y1 + dy),
      x2: redondear(ruta.x2 + dx),
      y2: redondear(ruta.y2 + dy),
      d: desplazarTrazado(ruta.d, dx, dy),
      lx: redondear(etiqueta.lx + dx),
      ly: redondear(etiqueta.ly + dy),
    };
  });

  return {
    cajas,
    aristas,
    ancho: maxX - minX,
    alto: maxY - minY,
    hayHuerfanos: huerfanos.size > 0,
    zonaHuerfanos: zonaHuerfanos
      ? {
          x: zonaHuerfanos.x + dx,
          y: zonaHuerfanos.y + dy,
          ancho: zonaHuerfanos.ancho,
        }
      : null,
  };
}
