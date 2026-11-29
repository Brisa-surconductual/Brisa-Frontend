// Escenarios de grafo (mismo formato que entrega `mapArbol`) compartidos por
// las pruebas geométricas del layout y la verificación en navegador.

const opciones = [
  { valor: 'si', etiqueta: 'Sí, me pasa seguido' },
  { valor: 'no', etiqueta: 'No' },
];
const pregunta = { tipo: 'OPCION_UNICA', obligatorio: true, opciones };

function nodo(id, orden, texto, extra = {}) {
  const { sinEntrada = false, ...resto } = extra;
  return {
    id,
    etiqueta: `${orden}. ${texto}`,
    texto,
    tipoNodo: sinEntrada ? 'MENSAJE' : 'PREGUNTA',
    orden,
    esNodoInicial: false,
    esNodoFinal: false,
    idContenido: null,
    entrada: sinEntrada ? null : pregunta,
    ...resto,
  };
}
const inicial = (id, orden, texto, extra) =>
  nodo(id, orden, texto, { esNodoInicial: true, ...extra });
const final = (id, orden, texto = 'Gracias por tu tiempo.') =>
  nodo(id, orden, texto, { esNodoFinal: true, sinEntrada: true });

// `valor` → «Si responde …»; sin valor → «Cualquier otra respuesta».
function regla(id, origenId, destinoId, ordenEvaluacion, valor) {
  return {
    id,
    origenId,
    destinoId,
    ordenEvaluacion,
    esPorDefecto: valor === undefined,
    regla:
      valor === undefined
        ? { operador: 'SIEMPRE', valorEsperado: null }
        : { operador: 'IGUALDAD', valorEsperado: { valor } },
  };
}

// Flujo de las capturas: ciclo d→a, avance automático b→c entre hermanos,
// c→fin saltando una fila.
function pequeno() {
  return {
    nodos: [
      inicial('a', 1, '¿Has sentido ganas de vapear hoy?'),
      nodo('b', 2, 'Respira profundo tres veces.', { sinEntrada: true }),
      nodo('c', 3, '¿Quieres repasar tus razones?'),
      nodo('d', 4, '¿Te ayudó el ejercicio?'),
      final('fin', 5),
    ],
    transiciones: [
      regla('t1', 'a', 'b', 1, 'si'),
      regla('t2', 'a', 'c', 2),
      regla('t3', 'c', 'd', 1, 'si'),
      regla('t4', 'c', 'fin', 2),
      regla('t5', 'd', 'a', 1, 'no'),
      regla('t6', 'd', 'fin', 2),
    ],
  };
}

// El de las capturas con huérfanos: x→y→c (y entra al árbol principal) y
// w suelto; antes quedaban todos en una fila.
function capturaConHuerfanos() {
  const base = pequeno();
  return {
    nodos: [
      ...base.nodos,
      nodo('x', 6, 'Nodo suelto 1'),
      nodo('y', 7, 'Nodo suelto 2'),
      nodo('w', 8, 'Nodo suelto 3'),
    ],
    transiciones: [
      ...base.transiciones,
      regla('tx', 'x', 'y', 1, 'si'),
      regla('ty', 'y', 'c', 1),
    ],
  };
}

function lineal() {
  return {
    nodos: [
      inicial('a', 1, 'Hola'),
      nodo('b', 2, 'Paso 2'),
      nodo('c', 3, 'Paso 3'),
      nodo('d', 4, 'Paso 4'),
      final('fin', 5),
    ],
    transiciones: [
      regla('ab', 'a', 'b', 1),
      regla('bc', 'b', 'c', 1),
      regla('cd', 'c', 'd', 1),
      regla('df', 'd', 'fin', 1),
    ],
  };
}

function bifurcaciones() {
  return {
    nodos: [
      inicial('a', 1, 'Inicio'),
      nodo('b', 2, 'Rama sí'),
      nodo('c', 3, 'Rama no'),
      nodo('d', 4, 'Sí → sí'),
      nodo('e', 5, 'Sí → no'),
      nodo('f', 6, 'No → cualquiera'),
      final('fin', 7),
    ],
    transiciones: [
      regla('ab', 'a', 'b', 1, 'si'),
      regla('ac', 'a', 'c', 2),
      regla('bd', 'b', 'd', 1, 'si'),
      regla('be', 'b', 'e', 2),
      regla('cf', 'c', 'f', 1),
      regla('df', 'd', 'fin', 1),
      regla('ef', 'e', 'fin', 1),
      regla('ff', 'f', 'fin', 1),
    ],
  };
}

function compartidos() {
  return {
    nodos: [
      inicial('a', 1, 'Inicio'),
      nodo('b', 2, 'Opción 1'),
      nodo('c', 3, 'Opción 2'),
      nodo('d', 4, 'Opción 3'),
      nodo('e', 5, 'Cierre común'),
      final('fin', 6),
    ],
    transiciones: [
      regla('ab', 'a', 'b', 1, 'si'),
      regla('ac', 'a', 'c', 2, 'no'),
      regla('ad', 'a', 'd', 3),
      regla('be', 'b', 'e', 1, 'si'),
      regla('bf', 'b', 'fin', 2),
      regla('ce', 'c', 'e', 1),
      regla('de', 'd', 'e', 1),
      regla('ef', 'e', 'fin', 1),
    ],
  };
}

// b→c conecta dos nodos que el recorrido en anchura deja en la misma fila.
function mismoNivel() {
  return {
    nodos: [
      inicial('a', 1, 'Inicio'),
      nodo('b', 2, 'Hermano 1'),
      nodo('c', 3, 'Hermano 2'),
      final('fin', 4),
    ],
    transiciones: [
      regla('ab', 'a', 'b', 1, 'si'),
      regla('ac', 'a', 'c', 2),
      regla('bc', 'b', 'c', 1, 'si'),
      regla('bf', 'b', 'fin', 2),
      regla('cf', 'c', 'fin', 1),
    ],
  };
}

function saltoNiveles() {
  return {
    nodos: [
      inicial('a', 1, 'Inicio'),
      nodo('b', 2, 'Paso 2'),
      nodo('c', 3, 'Paso 3'),
      nodo('d', 4, 'Paso 4'),
      final('fin', 5),
    ],
    transiciones: [
      regla('ab', 'a', 'b', 1, 'si'),
      regla('ad', 'a', 'd', 2, 'no'),
      regla('af', 'a', 'fin', 3),
      regla('bc', 'b', 'c', 1, 'si'),
      regla('bf', 'b', 'fin', 2),
      regla('cd', 'c', 'd', 1),
      regla('df', 'd', 'fin', 1),
    ],
  };
}

function ciclos() {
  const base = pequeno();
  return {
    ...base,
    transiciones: [
      ...base.transiciones,
      // c se repite a sí mismo y d vuelve también a c.
      regla('t7', 'c', 'c', 3, 'no'),
      regla('t8', 'd', 'c', 3, 'si'),
    ],
  };
}

function huerfanosVarios() {
  const base = lineal();
  return {
    nodos: [
      ...base.nodos,
      nodo('x', 6, 'Grupo 1 · inicio'),
      nodo('y', 7, 'Grupo 1 · medio'),
      nodo('z', 8, 'Grupo 1 · vuelve'),
      nodo('p', 9, 'Grupo 2 · inicio'),
      nodo('q', 10, 'Grupo 2 · al cierre'),
      nodo('s', 11, 'Suelto'),
    ],
    transiciones: [
      ...base.transiciones,
      regla('xy', 'x', 'y', 1, 'si'),
      regla('yz', 'y', 'z', 1),
      regla('zx', 'z', 'x', 1, 'no'),
      regla('pq', 'p', 'q', 1),
      regla('qf', 'q', 'fin', 1),
    ],
  };
}

// ~40 nodos: árbol binario con cierre común, saltos de nivel hacia el final,
// y un retorno.
function grande() {
  const total = 40;
  const nodos = Array.from({ length: total }, (_, i) =>
    i === 0
      ? inicial('n0', 1, 'Nodo 1: texto de prueba')
      : i === total - 1
        ? final(`n${i}`, i + 1)
        : nodo(`n${i}`, i + 1, `Nodo ${i + 1}: texto de prueba`),
  );
  const transiciones = [];
  for (let i = 0; i < total - 1; i += 1) {
    const hijos = [2 * i + 1, 2 * i + 2].filter((h) => h < total - 1);
    if (hijos.length === 0) {
      transiciones.push(regla(`f${i}`, `n${i}`, `n${total - 1}`, 1));
    }
    hijos.forEach((h, k) =>
      transiciones.push(
        regla(
          `t${i}-${h}`,
          `n${i}`,
          `n${h}`,
          k + 1,
          k === 0 ? 'si' : undefined,
        ),
      ),
    );
  }
  transiciones.push(regla('r-retorno', 'n20', 'n4', 3, 'no'));
  transiciones.push(regla('r-salto', 'n2', `n${total - 1}`, 3, 'no'));
  return { nodos, transiciones };
}

// Varias transiciones legítimas (condiciones distintas) entre los mismos
// nodos, alineados en vertical: a→b ×3, b→c ×2, c→fin ×2 saltando una fila,
// c→d única y d→fin ×2.
function paralelas() {
  return {
    nodos: [
      inicial('a', 1, '¿Has fumado hoy?'),
      nodo('b', 2, '¿Cuántas veces?'),
      nodo('c', 3, '¿Te sientes con ansiedad?'),
      nodo('d', 4, '¿Probaste respirar?'),
      final('fin', 5),
    ],
    transiciones: [
      regla('ab1', 'a', 'b', 1, 'si'),
      regla('ab2', 'a', 'b', 2, 'no'),
      regla('ab3', 'a', 'b', 3),
      regla('bc1', 'b', 'c', 1, 'si'),
      regla('bc2', 'b', 'c', 2),
      regla('cf1', 'c', 'fin', 1, 'si'),
      regla('cf2', 'c', 'fin', 2, 'no'),
      regla('cd', 'c', 'd', 3),
      regla('df1', 'd', 'fin', 1, 'si'),
      regla('df2', 'd', 'fin', 2),
    ],
  };
}

export const ESCENARIOS = Object.freeze({
  paralelas,
  pequeno,
  capturaConHuerfanos,
  lineal,
  bifurcaciones,
  compartidos,
  mismoNivel,
  saltoNiveles,
  ciclos,
  huerfanosVarios,
  grande,
});
