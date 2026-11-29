// 2. Organización jerárquica de un grupo de nodos (estilo Sugiyama):
//    - cada rama directa que salta varios niveles se parte con puntos de
//      paso, que reservan su propio hueco en cada fila intermedia (así la
//      rama nunca cruza una hoja);
//    - el orden dentro de cada fila minimiza cruces (baricentro + trasponer
//      vecinos), partiendo del orden de evaluación de las transiciones;
//    - las posiciones horizontales acercan cada hoja a sus vecinas
//      respetando separaciones mínimas (regresión isotónica, PAV).
// Todo es determinista: mismos datos, mismas posiciones.

const ITERACIONES_ORDEN = 24;
const RONDAS_TRASPONER = 8;
const RONDAS_POSICION = 10;

function crucesEntreFilas(tramos, posicion) {
  let cruces = 0;
  for (let i = 0; i < tramos.length; i += 1) {
    const [a1, b1] = tramos[i];
    for (let j = i + 1; j < tramos.length; j += 1) {
      const [a2, b2] = tramos[j];
      if (
        (posicion.get(a1) - posicion.get(a2)) *
          (posicion.get(b1) - posicion.get(b2)) <
        0
      ) {
        cruces += 1;
      }
    }
  }
  return cruces;
}

// Ajuste isotónico ponderado: posiciones lo más cerca posible de las
// deseadas con `x[i+1] - x[i] >= separacion[i]`.
export function ajustarConSeparacion(deseadas, separaciones, pesos) {
  const n = deseadas.length;
  const desplazamiento = [0];
  for (let i = 1; i < n; i += 1) {
    desplazamiento.push(desplazamiento[i - 1] + separaciones[i - 1]);
  }
  const bloques = [];
  for (let i = 0; i < n; i += 1) {
    bloques.push({
      peso: pesos[i],
      suma: pesos[i] * (deseadas[i] - desplazamiento[i]),
      cuenta: 1,
    });
    while (bloques.length > 1) {
      const b = bloques[bloques.length - 1];
      const a = bloques[bloques.length - 2];
      if (a.suma / a.peso <= b.suma / b.peso) break;
      bloques.splice(-2, 2, {
        peso: a.peso + b.peso,
        suma: a.suma + b.suma,
        cuenta: a.cuenta + b.cuenta,
      });
    }
  }
  const salida = [];
  for (const bloque of bloques) {
    const valor = bloque.suma / bloque.peso;
    for (let k = 0; k < bloque.cuenta; k += 1) {
      salida.push(valor + desplazamiento[salida.length]);
    }
  }
  return salida;
}

/**
 * @param {{ nodos: Array<{id: string}>, nivel: Map<string, number>, preorden: Map<string, number> }} grupo
 * @param {Array<{ id: string, origenId: string, destinoId: string }>} directas ramas que bajan de nivel
 * @param {{ anchoHoja: number, separacionHojas: number, separacionPaso: number, separacionPasoHaz?: number, separacionHojaPaso: number }} medidas
 */
export function organizarGrupo(grupo, directas, medidas) {
  const niveles =
    Math.max(0, ...grupo.nodos.map((n) => grupo.nivel.get(n.id))) + 1;
  const filas = Array.from({ length: niveles }, () => []);
  const semilla = new Map();

  for (const nodo of grupo.nodos) {
    filas[grupo.nivel.get(nodo.id)].push({ id: nodo.id, paso: false });
    semilla.set(nodo.id, grupo.preorden.get(nodo.id) ?? 0);
  }

  // Cadenas de cada rama: origen, puntos de paso por nivel intermedio, destino.
  const cadenas = new Map();
  const tramosPorFila = Array.from({ length: niveles }, () => []);
  directas.forEach((rama, indice) => {
    const desde = grupo.nivel.get(rama.origenId);
    const hasta = grupo.nivel.get(rama.destinoId);
    const cadena = [rama.origenId];
    for (let nivel = desde + 1; nivel < hasta; nivel += 1) {
      const id = `paso:${rama.id}:${nivel}`;
      filas[nivel].push({
        id,
        paso: true,
        haz: `${rama.origenId}>${rama.destinoId}`,
      });
      // Junto a su origen, en el orden de sus ramas.
      semilla.set(id, semilla.get(rama.origenId) + 0.5 + indice / 10000);
      cadena.push(id);
    }
    cadena.push(rama.destinoId);
    cadenas.set(rama.id, cadena);
    for (let k = 1; k < cadena.length; k += 1) {
      tramosPorFila[desde + k - 1].push([cadena[k - 1], cadena[k]]);
    }
  });

  const arriba = new Map();
  const abajo = new Map();
  tramosPorFila.flat().forEach(([a, b]) => {
    if (!abajo.has(a)) abajo.set(a, []);
    if (!arriba.has(b)) arriba.set(b, []);
    abajo.get(a).push(b);
    arriba.get(b).push(a);
  });

  // --- Orden dentro de cada fila ---
  filas.forEach((fila) =>
    fila.sort(
      (a, b) =>
        semilla.get(a.id) - semilla.get(b.id) || a.id.localeCompare(b.id),
    ),
  );
  const posicion = new Map();
  const indexar = () =>
    filas.forEach((fila) => fila.forEach((it, i) => posicion.set(it.id, i)));
  indexar();
  const crucesTotales = () =>
    tramosPorFila.reduce(
      (s, tramos) => s + crucesEntreFilas(tramos, posicion),
      0,
    );

  let mejor = { cruces: crucesTotales(), filas: filas.map((f) => [...f]) };
  for (let iter = 0; iter < ITERACIONES_ORDEN && mejor.cruces > 0; iter += 1) {
    const bajando = iter % 2 === 0;
    const orden = bajando
      ? filas.map((_, i) => i).slice(1)
      : filas
          .map((_, i) => i)
          .slice(0, -1)
          .reverse();
    for (const i of orden) {
      const vecinos = bajando ? arriba : abajo;
      const bary = new Map(
        filas[i].map((it) => {
          const v = vecinos.get(it.id) ?? [];
          return [
            it.id,
            v.length > 0
              ? v.reduce((s, id) => s + posicion.get(id), 0) / v.length
              : posicion.get(it.id),
          ];
        }),
      );
      filas[i].sort(
        (a, b) =>
          bary.get(a.id) - bary.get(b.id) ||
          posicion.get(a.id) - posicion.get(b.id),
      );
      filas[i].forEach((it, k) => posicion.set(it.id, k));
    }
    const cruces = crucesTotales();
    if (cruces < mejor.cruces)
      mejor = { cruces, filas: filas.map((f) => [...f]) };
  }
  mejor.filas.forEach((fila, i) => {
    filas[i] = fila;
  });
  indexar();

  // Trasponer vecinos de fila mientras reduzca cruces.
  const crucesAlrededor = (i) =>
    (i > 0 ? crucesEntreFilas(tramosPorFila[i - 1], posicion) : 0) +
    crucesEntreFilas(tramosPorFila[i], posicion);
  for (let ronda = 0; ronda < RONDAS_TRASPONER; ronda += 1) {
    let mejoro = false;
    filas.forEach((fila, i) => {
      for (let k = 0; k + 1 < fila.length; k += 1) {
        const antes = crucesAlrededor(i);
        [fila[k], fila[k + 1]] = [fila[k + 1], fila[k]];
        posicion.set(fila[k].id, k);
        posicion.set(fila[k + 1].id, k + 1);
        if (crucesAlrededor(i) < antes) {
          mejoro = true;
        } else {
          [fila[k], fila[k + 1]] = [fila[k + 1], fila[k]];
          posicion.set(fila[k].id, k);
          posicion.set(fila[k + 1].id, k + 1);
        }
      }
    });
    if (!mejoro) break;
  }

  // --- Posición horizontal (centro de cada elemento) ---
  // Dos pasos de ramas paralelas (mismo origen y destino) se separan más:
  // sus curvas y etiquetas no quedan pegadas.
  const separacion = (a, b) =>
    a.paso && b.paso
      ? a.haz === b.haz
        ? (medidas.separacionPasoHaz ?? medidas.separacionPaso)
        : medidas.separacionPaso
      : a.paso || b.paso
        ? medidas.anchoHoja / 2 + medidas.separacionHojaPaso
        : medidas.anchoHoja + medidas.separacionHojas;
  const separacionesDe = (fila) =>
    fila.slice(1).map((it, k) => separacion(fila[k], it));
  const centro = new Map();
  filas.forEach((fila) => {
    let x = 0;
    fila.forEach((it, k) => {
      if (k > 0) x += separacion(fila[k - 1], it);
      centro.set(it.id, x);
    });
  });
  // Los puntos de paso pesan más: una rama larga queda recta.
  const pesos = (fila) => fila.map((it) => (it.paso ? 2 : 1));
  const recolocar = (i, vecinosDe) => {
    const fila = filas[i];
    const deseadas = fila.map((it) => {
      const v = vecinosDe(it.id);
      return v.length > 0
        ? v.reduce((s, id) => s + centro.get(id), 0) / v.length
        : centro.get(it.id);
    });
    ajustarConSeparacion(deseadas, separacionesDe(fila), pesos(fila)).forEach(
      (x, k) => centro.set(fila[k].id, x),
    );
  };
  for (let ronda = 0; ronda < RONDAS_POSICION; ronda += 1) {
    for (let i = 1; i < niveles; i += 1)
      recolocar(i, (id) => arriba.get(id) ?? []);
    for (let i = niveles - 2; i >= 0; i -= 1)
      recolocar(i, (id) => abajo.get(id) ?? []);
  }
  // Pasada final con ambos lados: cada hoja entre su padre y sus hijos.
  for (let i = 0; i < niveles; i += 1) {
    recolocar(i, (id) => [...(arriba.get(id) ?? []), ...(abajo.get(id) ?? [])]);
  }

  // Borde izquierdo del grupo en 0.
  const mitad = (it) => (it.paso ? 0 : medidas.anchoHoja / 2);
  const izquierda = Math.min(
    ...filas.flat().map((it) => centro.get(it.id) - mitad(it)),
  );
  const derecha = Math.max(
    ...filas.flat().map((it) => centro.get(it.id) + mitad(it)),
  );
  for (const [id, x] of centro) centro.set(id, x - izquierda);

  return {
    niveles,
    ancho: derecha - izquierda,
    centro,
    columna: posicion,
    cadenas,
    cruces: crucesTotales(),
  };
}
