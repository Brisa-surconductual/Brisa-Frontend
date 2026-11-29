// 3. Enrutado de las ramas sobre posiciones ya decididas.
//    - Cada hoja reparte sus puntos de salida (borde inferior) y de llegada
//      (borde superior) en el orden de sus destinos/orígenes: dos ramas
//      nunca comparten punto ni se cruzan al salir de la misma hoja.
//    - Directas: curva suave entre filas, recta por su hueco reservado en
//      cada fila intermedia. Solo ocupan los pasillos entre filas.
//    - Retorno (ciclos y saltos entre grupos): bajan a una pista propia del
//      pasillo, rodean el dibujo por un carril lateral exterior, vuelven por
//      otra pista sobre la fila destino y entran por arriba con su flecha.
//    - Etiquetas: el primer punto libre de su rama que no tape hojas ni
//      otras etiquetas y pise el menor número de trazos ajenos.
import { CLASE_RAMA } from './treeGraph.js';
import {
  crucesEntre,
  densificar,
  medidaEtiqueta,
  muestrearTrazado,
  puntoDentro,
  rectsSeSolapan,
} from './treeGeometry.js';

export const MARGEN_PUERTO = 26;
// Distancia mínima entre un carril y una hoja o tramo vertical ajeno.
export const HOLGURA_CARRIL = 34;
export const CARRIL_PASO = 22;
const PESO_CRUCE = 400;
export const AIRE_ETIQUETAS = 8;
export const PISTA_BASE = 14;
export const PISTA_PASO = 10;
const RADIO_CODO = 10;
const r1 = (v) => Math.round(v * 10) / 10;

// Con muchas ramas en un mismo borde se usa casi todo el ancho de la hoja
// para separar al máximo sus flechas.
function puertos(cantidad, x, ancho) {
  const margen = cantidad > 5 ? 12 : MARGEN_PUERTO;
  const util = ancho - 2 * margen;
  return Array.from(
    { length: cantidad },
    (_, i) => x + margen + (util * (i + 1)) / (cantidad + 1),
  );
}

// Curva vertical en S entre dos puntos de pasillo. Sin `curvatura` la
// tangente es vertical en ambos extremos (sale recta de la hoja y entra recta
// a la siguiente). Con `curvatura`, los puntos de control se desplazan en
// horizontal y el centro de la curva queda exactamente `curvatura` px a un
// lado: así se separan las ramas paralelas entre los mismos nodos.
const FACTOR_CONTROL = 4 / 3;
function curvaS(a, b, curvatura = 0) {
  const c = (b.y - a.y) / 2;
  const k = curvatura * FACTOR_CONTROL;
  return `C ${r1(a.x + k)} ${r1(a.y + c)}, ${r1(b.x + k)} ${r1(b.y - c)}, ${r1(b.x)} ${r1(b.y)}`;
}

function bezier(a, b, t, curvatura = 0) {
  const c = (b.y - a.y) / 2;
  const k = curvatura * FACTOR_CONTROL;
  const u = 1 - t;
  return {
    x:
      u ** 3 * a.x +
      3 * u * u * t * (a.x + k) +
      3 * u * t * t * (b.x + k) +
      t ** 3 * b.x,
    y:
      u ** 3 * a.y +
      3 * u * u * t * (a.y + c) +
      3 * u * t * t * (b.y - c) +
      t ** 3 * b.y,
  };
}

// Haz de ramas paralelas (mismo origen y destino en filas contiguas): cada
// una se curva hacia su lado, simétricas respecto de la central (que, con un
// número impar, queda recta). La separación deja sitio a una etiqueta entre
// curvas y nunca supera `HAZ_MAX` hacia cada lado.
export const SEPARACION_HAZ = 76;
export const HAZ_MAX = 110;
export function curvaturasDeHaz(cantidad) {
  if (cantidad < 2) return [0];
  const paso = Math.min(SEPARACION_HAZ, (2 * HAZ_MAX) / (cantidad - 1));
  return Array.from(
    { length: cantidad },
    (_, i) => (i - (cantidad - 1) / 2) * paso,
  );
}

// Puntos de la curva donde probar la etiqueta: el centro primero y, si está
// ocupado, alternando hacia los extremos (en un haz las etiquetas quedan
// escalonadas en vez de amontonadas).
const T_ETIQUETA = [
  0.5, 0.35, 0.65, 0.22, 0.78, 0.42, 0.58, 0.28, 0.72, 0.17, 0.83,
];

// Polilínea ortogonal con codos redondeados.
export function trazarConCodos(puntos) {
  let d = `M ${r1(puntos[0].x)} ${r1(puntos[0].y)}`;
  for (let i = 1; i < puntos.length - 1; i += 1) {
    const [a, p, b] = [puntos[i - 1], puntos[i], puntos[i + 1]];
    const lin = Math.hypot(p.x - a.x, p.y - a.y);
    const lout = Math.hypot(b.x - p.x, b.y - p.y);
    const r = Math.min(RADIO_CODO, lin / 2, lout / 2);
    const entrada = {
      x: p.x - ((p.x - a.x) / lin) * r,
      y: p.y - ((p.y - a.y) / lin) * r,
    };
    const salida = {
      x: p.x + ((b.x - p.x) / lout) * r,
      y: p.y + ((b.y - p.y) / lout) * r,
    };
    d += ` L ${r1(entrada.x)} ${r1(entrada.y)} Q ${r1(p.x)} ${r1(p.y)}, ${r1(salida.x)} ${r1(salida.y)}`;
  }
  const fin = puntos[puntos.length - 1];
  return `${d} L ${r1(fin.x)} ${r1(fin.y)}`;
}

// Franjas verticales libres en las filas que recorre un retorno: a cada
// lado del dibujo y en los huecos entre hojas (p. ej. entre el árbol y la
// zona sin conexión). Solo cuentan las hojas de esas filas: un carril corto
// no rodea todo el dibujo.
function franjasLibres(obstaculos, yA, yB) {
  const ocupados = obstaculos
    .filter((o) => o.y < yB && o.y + o.alto > yA)
    .map((o) => [o.x - HOLGURA_CARRIL, o.x + o.ancho + HOLGURA_CARRIL])
    .sort((a, b) => a[0] - b[0]);
  const unidos = [];
  for (const [a, b] of ocupados) {
    const ultimo = unidos[unidos.length - 1];
    if (ultimo && a <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], b);
    else unidos.push([a, b]);
  }
  if (unidos.length === 0)
    return [
      {
        ranuras: (k) => (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * CARRIL_PASO,
      },
    ];
  const franjas = [
    // Exteriores: se apilan hacia fuera.
    { ranuras: (k) => unidos[0][0] - k * CARRIL_PASO },
    { ranuras: (k) => unidos[unidos.length - 1][1] + k * CARRIL_PASO },
  ];
  for (let i = 1; i < unidos.length; i += 1) {
    const desde = unidos[i - 1][1];
    const hasta = unidos[i][0];
    const medio = (desde + hasta) / 2;
    const cabe = Math.floor((hasta - desde) / CARRIL_PASO) + 1;
    // Interiores: desde el centro del hueco, alternando a cada lado.
    franjas.push({
      ranuras: (k) =>
        k < cabe
          ? medio + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * CARRIL_PASO
          : null,
    });
  }
  return franjas;
}

/**
 * @param {object} args
 * @param {Array<object>} args.ramas ramas con `clase`
 * @param {Map<string, {x: number, y: number}>} args.cajas esquina de cada hoja
 * @param {Map<string, Array<{x: number, arriba: number, abajo: number}>>} args.pasos huecos de cada rama directa en filas intermedias
 * @param {{ ancho: number, alto: number }} args.hoja
 * @param {Array<{x: number, y: number, ancho: number, alto: number}>} [args.obstaculos] otras zonas que no se pueden cruzar
 */
export function enrutarRamas({ ramas, cajas, pasos, hoja, obstaculos = [] }) {
  const centroX = (id) => cajas.get(id).x + hoja.ancho / 2;
  const abajoDe = (id) => cajas.get(id).y + hoja.alto;
  const arribaDe = (id) => cajas.get(id).y;
  const indice = new Map(ramas.map((r, i) => [r.id, i]));

  const bloqueos = [
    ...[...cajas.values()].map((c) => ({ ...c, ...hoja })),
    ...[...pasos.values()]
      .flat()
      .map((p) => ({
        x: p.x - 1,
        y: p.arriba,
        ancho: 2,
        alto: p.abajo - p.arriba,
      })),
    ...obstaculos,
  ];

  // Carril de cada retorno: los más cortos primero (quedan más cerca de sus
  // hojas, anidados); cada uno toma la ranura libre que menos recorrido
  // horizontal le exige.
  const retornos = ramas
    .filter((r) => r.clase === CLASE_RAMA.RETORNO)
    .map((r) => ({
      rama: r,
      desde: Math.min(arribaDe(r.destinoId), abajoDe(r.origenId)) - 60,
      hasta: Math.max(arribaDe(r.destinoId), abajoDe(r.origenId)) + 60,
    }))
    .sort(
      (a, b) =>
        a.hasta - a.desde - (b.hasta - b.desde) ||
        indice.get(a.rama.id) - indice.get(b.rama.id),
    );
  // Esbozo de las ramas ya conocidas (directas como polilíneas por sus
  // pasos) para estimar cuántas cortaría cada carril candidato.
  const esbozos = ramas
    .filter((r) => r.clase === CLASE_RAMA.DIRECTA)
    .map((r) => [
      { x: centroX(r.origenId), y: abajoDe(r.origenId) },
      ...(pasos.get(r.id) ?? []).flatMap((p) => [
        { x: p.x, y: p.arriba },
        { x: p.x, y: p.abajo },
      ]),
      { x: centroX(r.destinoId), y: arribaDe(r.destinoId) },
    ]);
  const carriles = [];
  const xCarrilDe = new Map();
  for (const r of retornos) {
    const libre = (x) =>
      !carriles.some(
        (c) =>
          Math.abs(c.x - x) < CARRIL_PASO - 2 &&
          r.desde < c.hasta + 12 &&
          c.desde < r.hasta + 12,
      );
    const xo = centroX(r.rama.origenId);
    const xd = centroX(r.rama.destinoId);
    let mejor = null;
    for (const franja of franjasLibres(bloqueos, r.desde, r.hasta)) {
      for (let k = 0; k < 60; k += 1) {
        const x = franja.ranuras(k);
        if (x === null) break;
        if (!libre(x)) continue;
        const ruta = [
          { x: xo, y: abajoDe(r.rama.origenId) + PISTA_BASE },
          { x, y: abajoDe(r.rama.origenId) + PISTA_BASE },
          { x, y: arribaDe(r.rama.destinoId) - PISTA_BASE },
          { x: xd, y: arribaDe(r.rama.destinoId) - PISTA_BASE },
        ];
        const cortes = esbozos.reduce((s, e) => s + crucesEntre(ruta, e), 0);
        // Un cruce pesa como un rodeo largo: se prefiere el carril limpio.
        const costo = Math.abs(xo - x) + Math.abs(xd - x) + cortes * PESO_CRUCE;
        if (!mejor || costo < mejor.costo - 0.5) mejor = { x, costo, ruta };
        break;
      }
    }
    carriles.push({ x: mejor.x, desde: r.desde, hasta: r.hasta });
    esbozos.push(mejor.ruta);
    xCarrilDe.set(r.rama.id, mejor.x);
  }

  // Hacia dónde va cada rama al salir y de dónde viene al llegar. Un
  // retorno sale y llega por el extremo del lado de su carril; entre dos
  // retornos del mismo lado, el de carril más lejano va más hacia dentro
  // (así sus tramos no se cortan).
  const rumboRetorno = (r, id) => {
    const dx = xCarrilDe.get(r.id) - centroX(id);
    return Math.sign(dx || 1) * (1e9 - Math.abs(dx));
  };
  const rumboSalida = (r) =>
    r.clase === CLASE_RAMA.RETORNO
      ? rumboRetorno(r, r.origenId)
      : (pasos.get(r.id)?.[0]?.x ?? centroX(r.destinoId));
  const rumboLlegada = (r) =>
    r.clase === CLASE_RAMA.RETORNO
      ? rumboRetorno(r, r.destinoId)
      : (pasos.get(r.id)?.at(-1)?.x ?? centroX(r.origenId));

  const repartir = (clave, rumbo) => {
    const grupos = new Map();
    for (const r of ramas) {
      const id = r[clave];
      if (!grupos.has(id)) grupos.set(id, []);
      grupos.get(id).push(r);
    }
    const x = new Map();
    for (const [id, lista] of grupos) {
      lista.sort(
        (a, b) => rumbo(a) - rumbo(b) || indice.get(a.id) - indice.get(b.id),
      );
      puertos(lista.length, cajas.get(id).x, hoja.ancho).forEach((px, i) =>
        x.set(lista[i].id, px),
      );
    }
    return x;
  };
  const xSalida = repartir('origenId', rumboSalida);
  const xLlegada = repartir('destinoId', rumboLlegada);

  // Pistas de pasillo: cada retorno tiene su propia altura bajo su origen y
  // sobre su destino; cuanto más lejos queda su carril, más lejos de la hoja
  // (su tramo horizontal pasa por fuera de los tramos de los más cercanos).
  const pistas = new Map();
  const asignarPistas = (clave, rama, puertoX) => {
    if (!pistas.has(clave)) pistas.set(clave, []);
    pistas
      .get(clave)
      .push({
        id: rama.id,
        distancia: Math.abs(xCarrilDe.get(rama.id) - puertoX),
      });
  };
  for (const { rama } of retornos) {
    asignarPistas(
      `abajo:${abajoDe(rama.origenId)}`,
      rama,
      xSalida.get(rama.id),
    );
    asignarPistas(
      `arriba:${arribaDe(rama.destinoId)}`,
      rama,
      xLlegada.get(rama.id),
    );
  }
  for (const lista of pistas.values()) {
    lista.sort(
      (a, b) =>
        a.distancia - b.distancia || indice.get(a.id) - indice.get(b.id),
    );
  }
  const pistaDe = (clave, id) =>
    pistas.get(clave).findIndex((p) => p.id === id);

  // Haces de ramas directas paralelas, en el orden de sus puertos de salida
  // (la de la izquierda se curva a la izquierda: no se cruzan entre sí).
  const haces = new Map();
  for (const r of ramas) {
    if (r.clase !== CLASE_RAMA.DIRECTA || (pasos.get(r.id)?.length ?? 0) > 0)
      continue;
    const clave = `${r.origenId}>${r.destinoId}`;
    if (!haces.has(clave)) haces.set(clave, []);
    haces.get(clave).push(r.id);
  }
  const curvaturaDe = new Map();
  for (const ids of haces.values()) {
    if (ids.length < 2) continue;
    ids.sort((a, b) => xSalida.get(a) - xSalida.get(b));
    curvaturasDeHaz(ids.length).forEach((k, i) => curvaturaDe.set(ids[i], k));
  }

  const rutas = new Map();
  for (const rama of ramas) {
    const inicio = { x: xSalida.get(rama.id), y: abajoDe(rama.origenId) };
    const fin = { x: xLlegada.get(rama.id), y: arribaDe(rama.destinoId) };
    const candidatos = [];
    let d;

    if (rama.clase === CLASE_RAMA.DIRECTA) {
      const tramos = [];
      let actual = inicio;
      d = `M ${r1(inicio.x)} ${r1(inicio.y)}`;
      for (const paso of pasos.get(rama.id) ?? []) {
        const entrada = { x: paso.x, y: paso.arriba };
        d += ` ${curvaS(actual, entrada)} L ${r1(paso.x)} ${r1(paso.abajo)}`;
        tramos.push([actual, entrada]);
        actual = { x: paso.x, y: paso.abajo };
      }
      const curvatura = curvaturaDe.get(rama.id) ?? 0;
      d += ` ${curvaS(actual, fin, curvatura)}`;
      tramos.push([actual, fin, curvatura]);
      // Primero el pasillo bajo el origen; luego el resto.
      for (const [a, b, k = 0] of tramos) {
        for (const t of T_ETIQUETA) candidatos.push(bezier(a, b, t, k));
      }
    } else {
      const xCarril = xCarrilDe.get(rama.id);
      const ySalida =
        inicio.y +
        PISTA_BASE +
        pistaDe(`abajo:${inicio.y}`, rama.id) * PISTA_PASO;
      const yLlegada =
        fin.y - PISTA_BASE - pistaDe(`arriba:${fin.y}`, rama.id) * PISTA_PASO;
      const puntos = [
        inicio,
        { x: inicio.x, y: ySalida },
        { x: xCarril, y: ySalida },
        { x: xCarril, y: yLlegada },
        { x: fin.x, y: yLlegada },
        fin,
      ];
      d = trazarConCodos(puntos);
      for (let y = (ySalida + yLlegada) / 2, k = 0; k < 40; k += 1) {
        const desplazamiento = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * 24;
        const yy = y + desplazamiento;
        if (
          yy > Math.min(ySalida, yLlegada) + 12 &&
          yy < Math.max(ySalida, yLlegada) - 12
        ) {
          candidatos.push({ x: xCarril, y: yy });
        }
      }
      candidatos.push({ x: (inicio.x + xCarril) / 2, y: ySalida });
      candidatos.push({ x: (fin.x + xCarril) / 2, y: yLlegada });
    }

    rutas.set(rama.id, {
      x1: r1(inicio.x),
      y1: r1(inicio.y),
      x2: r1(fin.x),
      y2: r1(fin.y),
      d,
      candidatos,
    });
  }
  return rutas;
}

/**
 * Ubica la etiqueta compacta de cada rama sobre su propio trazado.
 * @returns {Map<string, {lx: number, ly: number}>}
 */
export function ubicarEtiquetas(ramas, rutas, rectsHojas) {
  // Rejilla de puntos de todos los trazos: contar los que pisa una etiqueta
  // no recorre todas las ramas (con 40 nodos hay cientos de candidatos).
  const CELDA = 32;
  const rejilla = new Map();
  for (const r of ramas) {
    for (const q of densificar(muestrearTrazado(rutas.get(r.id).d), 4)) {
      const clave = `${Math.floor(q.x / CELDA)}:${Math.floor(q.y / CELDA)}`;
      if (!rejilla.has(clave)) rejilla.set(clave, []);
      rejilla.get(clave).push({ ...q, id: r.id });
    }
  }
  const pisados = (rect, propia) => {
    let total = 0;
    for (
      let cx = Math.floor((rect.x - 2) / CELDA);
      cx <= Math.floor((rect.x + rect.ancho + 2) / CELDA);
      cx += 1
    ) {
      for (
        let cy = Math.floor((rect.y - 2) / CELDA);
        cy <= Math.floor((rect.y + rect.alto + 2) / CELDA);
        cy += 1
      ) {
        for (const q of rejilla.get(`${cx}:${cy}`) ?? []) {
          if (q.id !== propia && puntoDentro(q, rect, 2)) total += 1;
        }
      }
    }
    return total;
  };
  const colocadas = [];
  const salida = new Map();
  // Primero las directas (sus pasillos son más estrechos).
  const orden = [...ramas].sort(
    (a, b) =>
      (a.clase === CLASE_RAMA.RETORNO) - (b.clase === CLASE_RAMA.RETORNO),
  );
  for (const rama of orden) {
    const { ancho, alto } = medidaEtiqueta(rama.etiqueta);
    let mejor = null;
    rutas.get(rama.id).candidatos.forEach((p, i) => {
      const rect = { x: p.x - ancho / 2, y: p.y - alto / 2, ancho, alto };
      const sobreHoja = rectsHojas.filter((h) =>
        rectsSeSolapan(rect, h, 4),
      ).length;
      // Aire mínimo entre etiquetas: escalonadas, nunca pegadas.
      const sobreEtiqueta = colocadas.filter((e) =>
        rectsSeSolapan(rect, e, AIRE_ETIQUETAS),
      ).length;
      const pisa = sobreHoja > 0 ? 0 : pisados(rect, rama.id);
      const costo = sobreHoja * 1e6 + sobreEtiqueta * 1e4 + pisa * 10 + i;
      if (!mejor || costo < mejor.costo) mejor = { costo, p, rect };
    });
    if (!mejor) continue;
    colocadas.push(mejor.rect);
    salida.set(rama.id, { lx: r1(mejor.p.x), ly: r1(mejor.p.y) });
  }
  return salida;
}
