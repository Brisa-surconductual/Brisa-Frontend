import { describe, expect, it } from 'vitest';

import { salidasOrdenadasDeNodo } from '../../../../../services/flujosAdmin.js';
import {
  buildTreeLayout,
  CAJA_ALTO,
  CAJA_ANCHO,
  CLASE_RAMA,
} from '../buildTreeLayout.js';
import { ESCENARIOS } from './__fixtures__/escenarios.js';
import {
  medirLayout,
  muestrearTrazado,
  rectEtiqueta,
  rectsSeSolapan,
} from './treeGeometry.js';
import { AIRE_ETIQUETAS, SEPARACION_HAZ } from './treeRouting.js';

// Pruebas geométricas del layout con escenarios completos: no basta con que
// el HTML exista, cada rama tiene que poder seguirse con la vista.
const HOJA = { ancho: CAJA_ANCHO, alto: CAJA_ALTO };
const construir = (nombre) => {
  const { nodos, transiciones } = ESCENARIOS[nombre]();
  return { nodos, transiciones, layout: buildTreeLayout(nodos, transiciones) };
};

// Máximo de cruces aceptado por escenario (medidos; el layout anterior tenía
// 6, 4, 5, 0, 0, 2, 0, 2, 7, 3 y 7). El de 40 nodos conserva un retorno que
// sale del centro del árbol y corta las ramas de su pasillo.
const CRUCES_MAX = {
  paralelas: 0,
  pequeno: 0,
  capturaConHuerfanos: 1,
  lineal: 0,
  bifurcaciones: 0,
  compartidos: 0,
  mismoNivel: 0,
  saltoNiveles: 0,
  ciclos: 0,
  huerfanosVarios: 0,
  grande: 10,
};

describe.each(Object.keys(ESCENARIOS))(
  'buildTreeLayout · escenario %s',
  (nombre) => {
    const { nodos, transiciones, layout } = construir(nombre);
    const cajaDe = new Map(layout.cajas.map((c) => [c.nodo.id, c]));
    const metricas = medirLayout(layout, HOJA);

    it('dibuja todos los nodos, una vez y en el orden recibido (orden de Tab)', () =>
      expect(layout.cajas.map((c) => c.nodo.id)).toEqual(
        nodos.map((n) => n.id),
      ));

    it('representa todas las transiciones reales y ninguna inventada', () => {
      const esperadas = nodos.flatMap((n) =>
        salidasOrdenadasDeNodo(n, nodos, transiciones).map((s) => s.id),
      );
      expect(layout.aristas.map((a) => a.id).sort()).toEqual(
        [...esperadas].sort(),
      );
    });

    it('ninguna rama atraviesa el interior de una hoja', () =>
      expect(metricas.invasiones).toEqual([]));

    it('sin tramos superpuestos entre ramas y con los cruces acotados', () => {
      expect(metricas.paresSuperpuestos).toBe(nombre === 'grande' ? 1 : 0);
      expect(metricas.cruces).toBeLessThanOrEqual(CRUCES_MAX[nombre]);
    });

    it('las hojas no se solapan y las etiquetas no tapan hojas ni otras etiquetas', () => {
      const rects = layout.cajas.map((c) => ({ x: c.x, y: c.y, ...HOJA }));
      for (let i = 0; i < rects.length; i += 1) {
        for (let j = i + 1; j < rects.length; j += 1) {
          expect(rectsSeSolapan(rects[i], rects[j], 20)).toBe(false);
        }
      }
      expect(metricas.etiquetasSobreHojas).toBe(0);
      expect(metricas.etiquetasSolapadas).toBe(0);
    });

    it('cada rama sale del borde inferior de su origen y llega al superior de su destino', () => {
      for (const arista of layout.aristas) {
        const origen = cajaDe.get(arista.origenId);
        const destino = cajaDe.get(arista.destinoId);
        const puntos = muestrearTrazado(arista.d);

        expect(arista.y1).toBeCloseTo(origen.y + CAJA_ALTO, 0);
        expect(arista.x1).toBeGreaterThan(origen.x);
        expect(arista.x1).toBeLessThan(origen.x + CAJA_ANCHO);
        expect(arista.y2).toBeCloseTo(destino.y, 0);
        expect(arista.x2).toBeGreaterThan(destino.x);
        expect(arista.x2).toBeLessThan(destino.x + CAJA_ANCHO);
        // El trazado es continuo de un extremo al otro (la flecha va al final).
        expect(puntos[0]).toEqual({ x: arista.x1, y: arista.y1 });
        expect(puntos.at(-1)).toEqual({ x: arista.x2, y: arista.y2 });
      }
    });

    it('las ramas directas siempre bajan; solo los retornos suben', () => {
      for (const arista of layout.aristas) {
        const bajan =
          cajaDe.get(arista.destinoId).y > cajaDe.get(arista.origenId).y;
        if (arista.clase === CLASE_RAMA.DIRECTA) expect(bajan).toBe(true);
        if (!bajan) expect(arista.clase).toBe(CLASE_RAMA.RETORNO);
      }
    });

    it('dos ramas nunca comparten punto de salida ni de llegada', () => {
      const salidas = layout.aristas.map((a) => `${a.origenId}@${a.x1}`);
      const llegadas = layout.aristas.map((a) => `${a.destinoId}@${a.x2}`);
      expect(new Set(salidas).size).toBe(salidas.length);
      expect(new Set(llegadas).size).toBe(llegadas.length);
    });

    it('todo cabe en el lienzo declarado', () => {
      for (const c of layout.cajas) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + CAJA_ANCHO).toBeLessThanOrEqual(layout.ancho);
        expect(c.y + CAJA_ALTO).toBeLessThanOrEqual(layout.alto);
      }
      for (const a of layout.aristas) {
        const e = rectEtiqueta(a);
        expect(e.x).toBeGreaterThanOrEqual(0);
        expect(e.x + e.ancho).toBeLessThanOrEqual(layout.ancho);
      }
    });

    it('es determinista', () =>
      expect(buildTreeLayout(nodos, transiciones)).toEqual(layout));
  },
);

describe('buildTreeLayout · casos de estructura', () => {
  const filaDe = (layout, id) =>
    layout.cajas.find((c) => c.nodo.id === id).fila;
  const claseDe = (layout, id) => layout.aristas.find((a) => a.id === id).clase;

  it('lineal: una columna recta, sin desplazamientos', () => {
    const { layout } = construir('lineal');
    expect(new Set(layout.cajas.map((c) => c.x)).size).toBe(1);
    expect(layout.aristas.every((a) => a.x1 === a.x2)).toBe(true);
  });

  it('mismo nivel: la rama entre hermanos baja una fila en vez de hacer un rizo', () => {
    const { layout } = construir('mismoNivel');
    expect(filaDe(layout, 'c')).toBe(filaDe(layout, 'b') + 1);
    expect(claseDe(layout, 'bc')).toBe(CLASE_RAMA.DIRECTA);
  });

  it('ciclos: d→a, c→c y d→c son retornos y no alteran los niveles', () => {
    const { layout } = construir('ciclos');
    for (const id of ['t5', 't7', 't8'])
      expect(claseDe(layout, id)).toBe(CLASE_RAMA.RETORNO);
    expect(filaDe(layout, 'a')).toBe(0);
    expect(filaDe(layout, 'fin')).toBe(
      Math.max(...layout.cajas.map((c) => c.fila)),
    );
  });

  it('saltos de nivel: la rama larga pasa por huecos reservados, sin tocar hojas', () => {
    const { layout } = construir('saltoNiveles');
    const af = layout.aristas.find((a) => a.id === 'af');
    expect(af.clase).toBe(CLASE_RAMA.DIRECTA);
    // Tramos rectos (L) por cada fila intermedia.
    expect(af.d.match(/ L /g).length).toBeGreaterThanOrEqual(3);
  });

  it('huérfanos: cada grupo conectado se organiza por niveles en su propia zona', () => {
    const { layout } = construir('huerfanosVarios');
    const caja = (id) => layout.cajas.find((c) => c.nodo.id === id);

    expect(
      ['x', 'y', 'z', 'p', 'q', 's'].every((id) => caja(id).huerfano),
    ).toBe(true);
    expect(['a', 'b', 'fin'].some((id) => caja(id).huerfano)).toBe(false);
    // x→y→z en filas sucesivas (no todos en una fila), p→q también.
    expect(caja('y').fila).toBe(caja('x').fila + 1);
    expect(caja('z').fila).toBe(caja('y').fila + 1);
    expect(caja('q').fila).toBe(caja('p').fila + 1);
    // z→x cierra un ciclo y q→fin entra al árbol: retornos, sin inventar nada.
    expect(claseDe(layout, 'zx')).toBe(CLASE_RAMA.RETORNO);
    expect(claseDe(layout, 'qf')).toBe(CLASE_RAMA.RETORNO);
    expect(layout.zonaHuerfanos).not.toBeNull();
    // Todos los sueltos quedan dentro de su zona rotulada.
    for (const id of ['x', 'y', 'z', 'p', 'q', 's']) {
      expect(caja(id).x).toBeGreaterThanOrEqual(layout.zonaHuerfanos.x);
      expect(caja(id).y).toBeGreaterThan(layout.zonaHuerfanos.y);
    }
  });

  it('sin huérfanos no hay zona sin conexión', () =>
    expect(construir('bifurcaciones').layout.zonaHuerfanos).toBeNull());

  it('la zona sin conexión va a la derecha en un lienzo apaisado y debajo en uno vertical', () => {
    const { nodos, transiciones } = ESCENARIOS.capturaConHuerfanos();
    const ancho = buildTreeLayout(nodos, transiciones, { proporcion: 16 / 9 });
    const alto = buildTreeLayout(nodos, transiciones, { proporcion: 3 / 4 });
    const fin = (l) => l.cajas.find((c) => c.nodo.id === 'fin');
    const suelto = (l) => l.cajas.find((c) => c.nodo.id === 'x');

    expect(suelto(ancho).x).toBeGreaterThan(fin(ancho).x + CAJA_ANCHO);
    expect(suelto(alto).y).toBeGreaterThan(fin(alto).y + CAJA_ALTO);
    expect(medirLayout(alto, HOJA).invasiones).toEqual([]);
  });
});

describe('buildTreeLayout · conexiones paralelas entre los mismos nodos', () => {
  const { layout } = construir('paralelas');
  const arista = (id) => layout.aristas.find((a) => a.id === id);
  // Desplazamiento horizontal del punto medio de la curva respecto de la
  // recta entre sus extremos (24 pasos por curva: el 12 es t = 0,5).
  const comba = (id) => {
    const a = arista(id);
    const medio = muestrearTrazado(a.d)[12];
    return Math.round(medio.x - (a.x1 + a.x2) / 2);
  };

  it('cada transición legítima tiene su propio trazo: ninguna se combina ni se oculta', () => {
    for (const id of [
      'ab1',
      'ab2',
      'ab3',
      'bc1',
      'bc2',
      'cf1',
      'cf2',
      'df1',
      'df2',
    ]) {
      expect(layout.aristas.filter((a) => a.id === id)).toHaveLength(1);
    }
  });

  it('tres ramas paralelas: curvas simétricas, la central recta', () =>
    expect(['ab1', 'ab2', 'ab3'].map(comba)).toEqual([
      -SEPARACION_HAZ,
      0,
      SEPARACION_HAZ,
    ]));

  it('dos ramas paralelas: curvas simétricas a cada lado', () => {
    const [izquierda, derecha] = ['bc1', 'bc2'].map(comba);
    expect(izquierda).toBe(-derecha);
    expect(derecha).toBeGreaterThanOrEqual(SEPARACION_HAZ / 2);
  });

  it('una rama única entre dos nodos conserva su recorrido sencillo, sin comba', () =>
    expect(comba('cd')).toBe(0));

  it('cada etiqueta queda sobre su propia curva y sin tapar a sus vecinas', () => {
    for (const id of ['ab1', 'ab2', 'ab3', 'bc1', 'bc2']) {
      const a = arista(id);
      const puntos = muestrearTrazado(a.d);
      const distancia = Math.min(
        ...puntos.map((p) => Math.hypot(p.x - a.lx, p.y - a.ly)),
      );
      expect(distancia).toBeLessThan(6);
    }
    // Con aire entre ellas (menos 1 px por redondeo), no solo sin solaparse.
    const rects = layout.aristas.map(rectEtiqueta);
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(rectsSeSolapan(rects[i], rects[j], AIRE_ETIQUETAS - 1)).toBe(
          false,
        );
      }
    }
  });

  it('las paralelas que saltan una fila pasan por huecos separados', () => {
    const tramoRecto = (id) => Number(arista(id).d.match(/ L ([\d.]+) /)[1]);
    expect(
      Math.round(Math.abs(tramoRecto('cf1') - tramoRecto('cf2'))),
    ).toBeGreaterThanOrEqual(64);
  });
});
