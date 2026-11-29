import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { FlowTreeDiagram } from './FlowTreeDiagram.jsx';
import { GROSOR_RAIZ } from './utils/treeVisual.js';

// ADR-0002: markup estático; la interacción se prueba en hooks y utils.
const motion = vi.hoisted(() => ({ reducir: false }));
vi.mock('motion/react', async (importOriginal) => ({
  ...(await importOriginal()),
  useReducedMotion: () => motion.reducir,
}));

const nodo = (id, extra = {}) => ({
  id,
  etiqueta: `${id}. Texto`,
  texto: 'Texto',
  tipoNodo: 'MENSAJE',
  esNodoInicial: false,
  esNodoFinal: false,
  orden: null,
  entrada: { tipo: 'OPCION_UNICA', opciones: [] },
  ...extra,
});
const transicion = (
  id,
  origenId,
  destinoId,
  ordenEvaluacion = 1,
  extra = {},
) => ({
  id,
  origenId,
  destinoId,
  ordenEvaluacion,
  regla: null,
  ...extra,
});
const render = (props) =>
  renderToStaticMarkup(<FlowTreeDiagram transiciones={[]} {...props} />);
const botonesHoja = (html) =>
  html.match(/<button type="button" aria-label="[^"]*Ver detalle"/g) ?? [];

beforeEach(() => {
  motion.reducir = false;
});

describe('FlowTreeDiagram', () => {
  it('un flujo sin nodos lo dice', () =>
    expect(render({ nodos: [] })).toContain('Este flujo aún no tiene nodos'));

  it('muestra cada nodo con su etiqueta y marca el inicial', () => {
    const html = render({ nodos: [nodo('1', { esNodoInicial: true })] });

    expect(html).toContain('1. Texto');
    expect(html).toContain('Nodo inicial');
  });

  it('avisa cuando hay nodos sin conexión, con texto y no solo color', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('suelto')],
    });

    expect(html).toContain('Sin conexión');
    expect(html).toContain('no tienen ninguna transición');
    expect(html).toContain('no se podrá publicar');
    expect(html).toContain(
      'aria-label="Sin conexión: suelto. Texto. Ver detalle"',
    );
  });

  it('no avisa cuando todos los nodos están conectados', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('2')],
      transiciones: [transicion('t1', '1', '2')],
    });

    expect(html).not.toContain('no tienen ninguna transición');
  });

  it('cada hoja es un botón con rótulo, etiqueta y sus transiciones como descripción', () => {
    const html = render({
      nodos: [
        nodo('1', { esNodoInicial: true }),
        nodo('2'),
        nodo('3', { esNodoFinal: true }),
      ],
      transiciones: [
        transicion('t1', '1', '2', 1),
        transicion('t2', '1', '3', 2, {
          esPorDefecto: true,
          regla: { operador: 'SIEMPRE', valorEsperado: null },
        }),
      ],
    });

    expect(html).toContain(
      'aria-label="Nodo inicial: 1. Texto. Ver detalle" aria-describedby="hoja-1-salidas"',
    );
    expect(html).toMatch(
      /<span id="hoja-1-salidas" class="sr-only">2 salidas: 1\. Automática → 2\. Texto; Por defecto: Cualquier otra respuesta → 3\. Texto\.<\/span>/,
    );
    expect(html).toContain(
      '<span id="hoja-3-salidas" class="sr-only">Cierra el flujo.</span>',
    );
    expect(html).toContain('Nodo final');
  });

  it('documenta el teclado y ofrece controles de cámara rotulados de 44 px', () => {
    const html = render({ nodos: [nodo('1', { esNodoInicial: true })] });

    expect(html).toContain(
      'Recorre las hojas con Tab y abre su detalle con Enter o Espacio.',
    );
    expect(html).toContain('role="group" aria-label="Controles del lienzo"');
    for (const accion of ['Acercar', 'Alejar', 'Encuadrar']) {
      expect(html).toMatch(
        new RegExp(
          `<button aria-controls="arbol-flujo-lienzo"[^>]*min-h-\\[44px\\][^>]*>.*?${accion}</button>`,
        ),
      );
    }
    expect(html).toContain(
      'id="arbol-flujo-lienzo" role="group" aria-label="Lienzo del árbol. Arrástralo para desplazarte."',
    );
  });

  it('anuncia la hoja seleccionada en una región aria-live educada', () =>
    expect(render({ nodos: [nodo('1', { esNodoInicial: true })] })).toContain(
      '<p aria-live="polite" class="sr-only">',
    ));

  it('sin hoja seleccionada no hay tarjeta ni "Editar", aunque se pueda editar', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true })],
      canEdit: true,
    });
    expect(html).not.toContain('arbol-presentacion-titulo');
    expect(html).not.toContain('Editar');
  });

  it('las ramas son más gruesas cerca de la raíz', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('2'), nodo('3')],
      transiciones: [transicion('a', '1', '2'), transicion('b', '2', '3')],
    });
    const grosores = [...html.matchAll(/stroke-width="([\d.]+)"/g)].map((m) =>
      Number(m[1]),
    );

    expect(grosores).toContain(GROSOR_RAIZ);
    expect(Math.min(...grosores)).toBeLessThan(GROSOR_RAIZ);
  });

  it('cada rama es un único trazo continuo con flecha; los retornos marcan su origen', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('2'), nodo('3')],
      // 2→1 vuelve hacia arriba: es un retorno por el carril lateral.
      transiciones: [
        transicion('a', '1', '2'),
        transicion('b', '2', '3'),
        transicion('c', '2', '1', 2),
      ],
    });
    const trazo = (id) =>
      html.match(new RegExp(`<path data-rama="${id}"[^>]*>`))?.[0] ?? '';

    for (const id of ['a', 'b', 'c']) {
      expect(html.match(new RegExp(`data-rama="${id}"`, 'g'))).toHaveLength(1);
      expect(trazo(id)).toContain('marker-end="url(#flecha-transicion)"');
    }
    expect(trazo('c')).toContain('marker-start="url(#origen-retorno)"');
    expect(trazo('a')).not.toContain('marker-start');
    // Sin placas ni máscaras que oculten tramos.
    expect(html).not.toMatch(/<mask|data-recorte|data-conectores/);
  });

  it('agrupa los nodos sin conexión en una zona rotulada', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('suelto')],
    });
    expect(html).toContain('Nodos sin conexión');
    expect(
      render({ nodos: [nodo('1', { esNodoInicial: true })] }),
    ).not.toContain('Nodos sin conexión');
  });

  it('conserva la regla completa de cada rama (orden y tipo) para puntero y foco', () => {
    const html = render({
      nodos: [nodo('1', { esNodoInicial: true }), nodo('2')],
      transiciones: [
        transicion('t1', '1', '2', 3, {
          regla: {
            operador: 'IGUALDAD',
            valorEsperado: { valor: 'una respuesta muy larga que se recorta' },
          },
        }),
      ],
    });

    expect(html).toContain(
      'title="3. Si responde «una respuesta muy larga que se recorta»"',
    );
    expect(html).toContain('group-data-[desplegada]:block');
  });

  it('con movimiento reducido no hay animación de crecimiento', () => {
    const props = {
      nodos: [nodo('1', { esNodoInicial: true }), nodo('2')],
      transiciones: [transicion('t1', '1', '2')],
    };
    const animado = render(props);
    motion.reducir = true;
    const reducido = render(props);

    expect(animado).toContain('opacity:0');
    expect(reducido).not.toContain('opacity:0');
  });

  it('un flujo de 40 nodos dibuja 40 hojas operables', () => {
    const nodos = Array.from({ length: 40 }, (_, i) =>
      nodo(`n${i}`, { esNodoInicial: i === 0, orden: i + 1 }),
    );
    // Árbol binario: cada nodo i ramifica a 2i+1 y 2i+2.
    const transiciones = nodos.flatMap((_, i) =>
      [2 * i + 1, 2 * i + 2]
        .filter((h) => h < 40)
        .map((h, k) => transicion(`t${i}-${h}`, `n${i}`, `n${h}`, k + 1)),
    );
    const html = render({ nodos, transiciones });

    expect(botonesHoja(html)).toHaveLength(40);
    expect(html).not.toContain('Sin conexión');
  });
});
