import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GuiasOpcionales } from './GuiasOpcionales.jsx';

/*
 * Interacción sin DOM (entorno node): useState conserva su valor entre
 * «renderizados», como React con el componente montado. Así se comprueba que
 * la decisión del estudiante no cambia al escribir ni al volver a pintar.
 */
const react = vi.hoisted(() => ({ estado: undefined, montado: false }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    if (!react.montado) {
      react.estado = initial;
      react.montado = true;
    }
    return [
      react.estado,
      (valor) => {
        react.estado = valor;
      },
    ];
  },
}));

const GUIAS = [{ texto: 'Guía de prueba 1' }, { texto: 'Guía de prueba 2' }];

// Recorre el árbol de elementos devuelto por el componente.
function buscar(nodo, condicion) {
  if (!nodo || typeof nodo !== 'object') return null;
  if (Array.isArray(nodo)) {
    for (const hijo of nodo) {
      const hallado = buscar(hijo, condicion);
      if (hallado) return hallado;
    }
    return null;
  }
  if (condicion(nodo)) return nodo;
  return buscar(nodo.props?.children, condicion);
}

const pintar = (props = {}) =>
  GuiasOpcionales({ guias: GUIAS, abiertoAlInicio: true, ...props });
const boton = (arbol) => buscar(arbol, (n) => n.type === 'button');
const lista = (arbol) => buscar(arbol, (n) => n.type === 'ul');

beforeEach(() => {
  react.estado = undefined;
  react.montado = false;
});

describe('GuiasOpcionales: expandir y contraer (RF-41)', () => {
  it('el botón alterna el panel y lo anuncia con aria-expanded', () => {
    let arbol = pintar();
    expect(boton(arbol).props['aria-expanded']).toBe(true);
    expect(lista(arbol).props.hidden).toBe(false);

    boton(arbol).props.onClick();
    arbol = pintar();
    expect(boton(arbol).props['aria-expanded']).toBe(false);
    expect(lista(arbol).props.hidden).toBe(true);

    boton(arbol).props.onClick();
    arbol = pintar();
    expect(boton(arbol).props['aria-expanded']).toBe(true);
  });

  it('es un botón nativo de tipo button: teclado y táctil, sin enviar el formulario', () => {
    const b = boton(pintar());

    expect(b.props.type).toBe('button');
    expect(b.props['aria-controls']).toBe(lista(pintar()).props.id);
  });

  it('contraído permanece contraído durante la misma entrada aunque cambie el texto', () => {
    boton(pintar()).props.onClick();

    // Otros renderizados: el estudiante escribe, borra todo o hay un error.
    for (const abiertoAlInicio of [false, true, true]) {
      const arbol = pintar({ abiertoAlInicio });
      expect(boton(arbol).props['aria-expanded']).toBe(false);
      expect(lista(arbol).props.hidden).toBe(true);
    }
  });

  it('si nació colapsado (ya había texto), escribir o borrar no lo abre', () => {
    pintar({ abiertoAlInicio: false });

    expect(boton(pintar({ abiertoAlInicio: true })).props['aria-expanded']).toBe(false);
  });

  it('contraer no modifica las guías recibidas', () => {
    const guias = GUIAS.map((g) => ({ ...g }));
    boton(pintar({ guias })).props.onClick();

    expect(guias).toEqual(GUIAS);
    expect(lista(pintar({ guias })).props.children).toHaveLength(2);
  });
});
