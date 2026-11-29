import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button } from '@/shared/components/ui/Button/index.js';

import { TreePresentationCard } from './TreePresentationCard.jsx';

const NODO = Object.freeze({
  id: 'a',
  etiqueta: '1. ¿Cómo te sientes hoy?',
  texto: '¿Cómo te sientes hoy?\nResponde con sinceridad.',
  tipoNodo: 'PREGUNTA',
  esNodoInicial: true,
  esNodoFinal: false,
  entrada: { tipo: 'OPCION_UNICA', opciones: [] },
  idContenido: null,
});
const OPCION = (id, destinoId, extra = {}) => ({
  id,
  destinoId,
  orden: 1,
  regla: 'Si responde «Bien»',
  destino: `${destinoId}. Destino`,
  esPorDefecto: false,
  esImplicita: false,
  visitado: false,
  ...extra,
});

const props = (extra = {}) => ({
  nodo: NODO,
  opciones: [OPCION('t1', 'b')],
  siguiente: OPCION('t1', 'b'),
  onSiguiente: vi.fn(),
  onElegir: vi.fn(),
  onAnterior: vi.fn(),
  onEditar: vi.fn(),
  onCerrar: vi.fn(),
  ...extra,
});
const html = (extra) =>
  renderToStaticMarkup(<TreePresentationCard {...props(extra)} />);

function buscar(nodo, predicado, encontrados = []) {
  if (Array.isArray(nodo))
    nodo.forEach((h) => buscar(h, predicado, encontrados));
  else if (nodo && typeof nodo === 'object' && nodo.props) {
    if (predicado(nodo)) encontrados.push(nodo);
    Object.values(nodo.props).forEach((v) => buscar(v, predicado, encontrados));
  }
  return encontrados;
}
const textoDe = (el) =>
  [el.props.children]
    .flat(Infinity)
    .filter((c) => typeof c === 'string')
    .join('');
const boton = (arbol, texto) =>
  buscar(arbol, (el) => el.type === Button && textoDe(el).includes(texto))[0];

describe('TreePresentationCard (RF-25, modo presentación)', () => {
  it('muestra el texto completo (RF-26), tipo, respuesta y salidas', () => {
    const markup = html();

    expect(markup).toContain('¿Cómo te sientes hoy?\nResponde con sinceridad.');
    expect(markup).toContain('whitespace-pre-line');
    expect(markup).toContain('Tipo: PREGUNTA');
    expect(markup).toContain('Nodo inicial');
    expect(markup).toContain('Selección única');
    expect(markup).toContain('1. Si responde «Bien» → b. Destino');
  });

  it('es una región rotulada por su título enfocable (sin trampa modal)', () => {
    const markup = html();
    expect(markup).toMatch(
      /<section aria-labelledby="arbol-presentacion-titulo"/,
    );
    expect(markup).toMatch(/<h3 id="arbol-presentacion-titulo" tabindex="-1"/);
    expect(markup).not.toContain('aria-modal');
  });

  it('un nodo sin respuesta lo indica', () =>
    expect(html({ nodo: { ...NODO, entrada: null } })).toContain(
      'No requiere respuesta: el estudiante solo pulsa «Continuar».',
    ));

  it('una salida única habilita "Siguiente" hacia su destino', () => {
    const p = props();
    const arbol = TreePresentationCard(p);
    const siguiente = boton(arbol, 'Siguiente');

    expect(siguiente.props.disabled).toBe(false);
    expect(siguiente.props['aria-label']).toBe('Siguiente: b. Destino');
    siguiente.props.onClick();
    expect(p.onSiguiente).toHaveBeenCalledWith('b');
  });

  it('con varias salidas no elige ninguna: cada una tiene su botón', () => {
    const p = props({
      opciones: [
        OPCION('t1', 'b'),
        OPCION('t2', 'c', { orden: 2, regla: 'Si responde «Mal»' }),
      ],
      siguiente: null,
    });
    const arbol = TreePresentationCard(p);
    const seguir = buscar(
      arbol,
      (el) => el.type === Button && textoDe(el).includes('Seguir esta rama'),
    );

    expect(boton(arbol, 'Siguiente').props.disabled).toBe(true);
    expect(seguir.map((b) => b.props['aria-label'])).toEqual([
      'Seguir la rama: 1. Si responde «Bien» → b. Destino',
      'Seguir la rama: 2. Si responde «Mal» → c. Destino',
    ]);
    seguir[1].props.onClick();
    expect(p.onElegir).toHaveBeenCalledWith('c');
    expect(renderToStaticMarkup(arbol)).toContain(
      'Hay varias salidas: elige cuál seguir.',
    );
  });

  it('sin salidas lo dice y "Siguiente" queda deshabilitado', () => {
    const arbol = TreePresentationCard(
      props({ opciones: [], siguiente: null }),
    );
    expect(boton(arbol, 'Siguiente').props.disabled).toBe(true);
    expect(renderToStaticMarkup(arbol)).toContain('Este nodo no tiene salidas');
  });

  it('"Anterior" depende del historial', () => {
    expect(
      boton(TreePresentationCard(props()), 'Anterior').props.disabled,
    ).toBe(true);
    expect(
      boton(TreePresentationCard(props({ puedeRetroceder: true })), 'Anterior')
        .props.disabled,
    ).toBe(false);
  });

  it('"Editar nodo" solo con permiso, y llama al editor existente', () => {
    expect(html()).not.toContain('Editar');

    const p = props({ canEdit: true });
    const editar = boton(TreePresentationCard(p), 'Editar nodo');
    editar.props.onClick();
    expect(p.onEditar).toHaveBeenCalledWith(NODO);
  });

  it('"Ver árbol completo" y Escape cierran el detalle', () => {
    const p = props();
    const arbol = TreePresentationCard(p);
    boton(arbol, 'Ver árbol completo').props.onClick();
    arbol.props.onKeyDown({ key: 'Escape', stopPropagation: vi.fn() });
    arbol.props.onKeyDown({ key: 'Tab', stopPropagation: vi.fn() });

    expect(p.onCerrar).toHaveBeenCalledTimes(2);
  });

  it('todos los botones tienen al menos 44 px de alto', () => {
    const botones = buscar(
      TreePresentationCard(props({ canEdit: true })),
      (el) => el.type === Button,
    );
    expect(botones.length).toBeGreaterThan(0);
    botones.forEach((b) => expect(b.props.className).toContain('min-h-[44px]'));
  });

  it('un nodo intermedio se rotula por su papel, sin repetir el tipo', () => {
    const markup = html({ nodo: { ...NODO, esNodoInicial: false } });
    expect(markup).toContain('Nodo intermedio');
    expect(markup.match(/PREGUNTA/g)).toHaveLength(1);
  });

  it('un nodo huérfano lo explica', () =>
    expect(html({ huerfano: true })).toContain(
      'Ninguna transición alcanza este nodo',
    ));
});
