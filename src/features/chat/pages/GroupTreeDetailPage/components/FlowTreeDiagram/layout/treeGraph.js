// 1. Grafo del flujo a partir de las transiciones reales: ramas (explícitas
// en orden de evaluación más el avance implícito), alcance desde el nodo
// inicial, grupos de nodos sin conexión, ramas de retorno (ciclos) y niveles.
// No decide posiciones en el lienzo.
import {
  describirRegla,
  destinoImplicito,
} from '../../../../../services/flujosAdmin.js';

export const TIPO_RAMA = Object.freeze({
  REGLA: 'REGLA',
  POR_DEFECTO: 'POR_DEFECTO',
  IMPLICITA: 'IMPLICITA',
});

// Cómo se dibuja una rama: hacia abajo entre niveles (`DIRECTA`) o por un
// carril lateral (`RETORNO`: ciclos y ramas que suben a otro grupo).
export const CLASE_RAMA = Object.freeze({
  DIRECTA: 'DIRECTA',
  RETORNO: 'RETORNO',
});

const ETIQUETA_RAMA_MAX = 26;

export function ordenarPorOrdenYId(a, b) {
  const ordenA = a.orden ?? Number.MAX_SAFE_INTEGER;
  const ordenB = b.orden ?? Number.MAX_SAFE_INTEGER;
  return ordenA !== ordenB
    ? ordenA - ordenB
    : String(a.id).localeCompare(String(b.id));
}

function recortar(texto) {
  return texto.length > ETIQUETA_RAMA_MAX
    ? `${texto.slice(0, ETIQUETA_RAMA_MAX).trimEnd()}…`
    : texto;
}

// Ramas del árbol: transiciones explícitas (en orden de evaluación) más el
// avance implícito de los nodos sin respuesta y sin transiciones.
export function construirRamas(nodos, transiciones, porId) {
  const explicitas = [...transiciones]
    .filter((t) => porId.has(t.origenId) && porId.has(t.destinoId))
    .sort((a, b) => (a.ordenEvaluacion ?? 0) - (b.ordenEvaluacion ?? 0))
    .map((t) => {
      const porDefecto = t.esPorDefecto === true;
      const regla = describirRegla(t, porId.get(t.origenId));
      return {
        id: t.id,
        origenId: t.origenId,
        destinoId: t.destinoId,
        ordenEvaluacion: t.ordenEvaluacion ?? null,
        tipo: porDefecto ? TIPO_RAMA.POR_DEFECTO : TIPO_RAMA.REGLA,
        etiqueta: porDefecto
          ? 'Otra respuesta'
          : t.ordenEvaluacion
            ? recortar(`${t.ordenEvaluacion}. ${regla}`)
            : recortar(regla),
        titulo: regla,
      };
    });

  const implicitas = nodos.flatMap((nodo) => {
    const destino = destinoImplicito(nodo, nodos, transiciones);
    return destino
      ? [
          {
            id: `implicita-${nodo.id}`,
            origenId: nodo.id,
            destinoId: destino.id,
            ordenEvaluacion: null,
            tipo: TIPO_RAMA.IMPLICITA,
            etiqueta: 'Automática',
            titulo: 'Avanza al siguiente nodo por orden',
          },
        ]
      : [];
  });

  return [...explicitas, ...implicitas];
}

function alcanzablesDesde(inicioId, salidas) {
  const vistos = new Set([inicioId]);
  const pendientes = [inicioId];
  while (pendientes.length > 0) {
    const actual = pendientes.shift();
    for (const rama of salidas.get(actual) ?? []) {
      if (!vistos.has(rama.destinoId)) {
        vistos.add(rama.destinoId);
        pendientes.push(rama.destinoId);
      }
    }
  }
  return vistos;
}

// Grupos de nodos sin conexión unidos entre sí por alguna rama (en cualquier
// sentido). Cada grupo se dibuja como un subgrafo propio.
function gruposSinConexion(sueltos, ramas, porId) {
  const grupoDe = new Map(sueltos.map((n) => [n.id, n.id]));
  const raiz = (id) => {
    let r = id;
    while (grupoDe.get(r) !== r) r = grupoDe.get(r);
    return r;
  };
  for (const rama of ramas) {
    if (grupoDe.has(rama.origenId) && grupoDe.has(rama.destinoId)) {
      const a = raiz(rama.origenId);
      const b = raiz(rama.destinoId);
      if (a !== b) grupoDe.set(b, a);
    }
  }
  const grupos = new Map();
  for (const nodo of sueltos) {
    const r = raiz(nodo.id);
    if (!grupos.has(r)) grupos.set(r, []);
    grupos.get(r).push(porId.get(nodo.id));
  }
  return [...grupos.values()]
    .map((miembros) => miembros.sort(ordenarPorOrdenYId))
    .sort((a, b) => ordenarPorOrdenYId(a[0], b[0]));
}

// Recorrido en profundidad desde las raíces del grupo (hijos en orden de
// evaluación): una rama hacia un nodo aún en la pila cierra un ciclo y es de
// retorno. El resto forma un grafo acíclico que define los niveles.
function clasificarGrupo(miembros, raices, salidas) {
  const enGrupo = new Set(miembros.map((n) => n.id));
  const estado = new Map();
  const preorden = new Map();
  const postorden = [];
  const retorno = new Set();

  const visitar = (inicioId) => {
    const pila = [{ id: inicioId, i: 0 }];
    estado.set(inicioId, 'pila');
    preorden.set(inicioId, preorden.size);
    while (pila.length > 0) {
      const marco = pila[pila.length - 1];
      const ramas = (salidas.get(marco.id) ?? []).filter((r) =>
        enGrupo.has(r.destinoId),
      );
      if (marco.i >= ramas.length) {
        estado.set(marco.id, 'hecho');
        postorden.push(marco.id);
        pila.pop();
        continue;
      }
      const rama = ramas[marco.i];
      marco.i += 1;
      const destino = estado.get(rama.destinoId);
      if (destino === 'pila') {
        retorno.add(rama.id);
      } else if (!destino) {
        estado.set(rama.destinoId, 'pila');
        preorden.set(rama.destinoId, preorden.size);
        pila.push({ id: rama.destinoId, i: 0 });
      }
    }
  };
  for (const raiz of raices) if (!estado.has(raiz.id)) visitar(raiz.id);
  for (const nodo of miembros) if (!estado.has(nodo.id)) visitar(nodo.id);

  // Nivel = camino más largo desde una raíz por ramas directas: toda rama
  // directa baja al menos un nivel (nunca hay ramas entre hermanos de fila).
  const nivel = new Map(miembros.map((n) => [n.id, 0]));
  for (const id of [...postorden].reverse()) {
    for (const rama of salidas.get(id) ?? []) {
      if (!enGrupo.has(rama.destinoId) || retorno.has(rama.id)) continue;
      nivel.set(
        rama.destinoId,
        Math.max(nivel.get(rama.destinoId), nivel.get(id) + 1),
      );
    }
  }
  return { nivel, preorden, retorno };
}

/**
 * @returns {{
 *   ramas: Array<object>,
 *   grupos: Array<{ principal: boolean, nodos: Array<object>, nivel: Map<string, number>, preorden: Map<string, number> }>,
 *   claseDe: Map<string, string>,
 *   huerfanos: Set<string>,
 * }}
 */
export function analizarGrafo(nodos, transiciones) {
  const porId = new Map(nodos.map((nodo) => [nodo.id, nodo]));
  const ramas = construirRamas(nodos, transiciones, porId);
  const salidas = new Map();
  for (const rama of ramas) {
    if (!salidas.has(rama.origenId)) salidas.set(rama.origenId, []);
    salidas.get(rama.origenId).push(rama);
  }

  const inicial = nodos.find((nodo) => nodo.esNodoInicial);
  const alcanzables = inicial
    ? alcanzablesDesde(inicial.id, salidas)
    : new Set();
  const sueltos = nodos.filter((n) => !alcanzables.has(n.id));
  const grupoDe = new Map();
  const grupos = [];

  if (inicial) {
    const miembros = nodos.filter((n) => alcanzables.has(n.id));
    const { nivel, preorden, retorno } = clasificarGrupo(
      miembros,
      [inicial],
      salidas,
    );
    // El nodo final (sin salidas directas) cierra el árbol en su propia fila.
    const final = miembros.find(
      (n) =>
        n.esNodoFinal &&
        n !== inicial &&
        !(salidas.get(n.id) ?? []).some((r) => !retorno.has(r.id)),
    );
    if (final) {
      const otros = miembros
        .filter((n) => n !== final)
        .map((n) => nivel.get(n.id));
      nivel.set(final.id, Math.max(0, ...otros) + 1);
    }
    grupos.push({ principal: true, nodos: miembros, nivel, preorden, retorno });
  }

  for (const miembros of gruposSinConexion(sueltos, ramas, porId)) {
    const ids = new Set(miembros.map((n) => n.id));
    const conEntrada = new Set(
      ramas
        .filter(
          (r) =>
            ids.has(r.origenId) &&
            ids.has(r.destinoId) &&
            r.origenId !== r.destinoId,
        )
        .map((r) => r.destinoId),
    );
    const raices = miembros.filter((n) => !conEntrada.has(n.id));
    const clasif = clasificarGrupo(
      miembros,
      raices.length > 0 ? raices : [miembros[0]],
      salidas,
    );
    grupos.push({ principal: false, nodos: miembros, ...clasif });
  }
  grupos.forEach((grupo, indice) =>
    grupo.nodos.forEach((n) => grupoDe.set(n.id, indice)),
  );

  // Directa: dentro del grupo y hacia abajo. Retorno: ciclo o salto a otro
  // grupo (un suelto que entra al árbol principal).
  const claseDe = new Map(
    ramas.map((rama) => {
      const grupo = grupos[grupoDe.get(rama.origenId)];
      const directa =
        grupoDe.get(rama.origenId) === grupoDe.get(rama.destinoId) &&
        !grupo.retorno.has(rama.id);
      return [rama.id, directa ? CLASE_RAMA.DIRECTA : CLASE_RAMA.RETORNO];
    }),
  );

  return {
    ramas,
    grupos,
    grupoDe,
    claseDe,
    huerfanos: new Set(sueltos.map((n) => n.id)),
  };
}
