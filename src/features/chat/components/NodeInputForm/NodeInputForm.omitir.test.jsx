import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { TIPO_ENTRADA } from '../../types/index.js';
import { TEXTO_OMITIR_DESEO_SOS } from '../../types/sos.js';
import { NodeInputForm } from './NodeInputForm.jsx';

/*
 * RF-43 v2.0: «Prefiero no responder» en la pregunta inicial del SOS.
 * Sin DOM: el formulario se invoca como función con el valor elegido
 * controlado y se ejecutan sus manejadores reales sobre el árbol.
 */
const stub = vi.hoisted(() => ({ activo: false, valor: null }));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    useState: (inicial) =>
      stub.activo ? [stub.valor, () => {}] : actual.useState(inicial),
    useEffect: (...args) =>
      stub.activo ? undefined : actual.useEffect(...args),
    useId: () => (stub.activo ? 'id' : actual.useId()),
    useRef: (inicial) =>
      stub.activo ? { current: inicial } : actual.useRef(inicial),
  };
});

const PREGUNTA = 'Del 0 al 10, ¿qué tan fuerte es tu deseo de vapear ahora?';

const nodo = (entrada) => ({
  idNodo: 'n1',
  tipoNodo: 'MENSAJE',
  esTerminal: false,
  bloques: [{ orden: 1, tipo: 'TEXTO', texto: PREGUNTA }],
  entrada,
});

const escala = (obligatorio = false) =>
  nodo({
    tipo: TIPO_ENTRADA.ESCALA,
    obligatorio,
    min: 0,
    max: 10,
    paso: 1,
    opciones: null,
    etiquetas: null,
  });

function arbol(props, valor = null) {
  stub.activo = true;
  stub.valor = valor;
  try {
    return NodeInputForm({ onResponder: () => {}, ...props });
  } finally {
    stub.activo = false;
  }
}

function buscar(nodoArbol, predicado, encontrados = []) {
  if (Array.isArray(nodoArbol)) {
    for (const hijo of nodoArbol) buscar(hijo, predicado, encontrados);
  } else if (nodoArbol && typeof nodoArbol === 'object' && nodoArbol.props) {
    if (predicado(nodoArbol)) encontrados.push(nodoArbol);
    buscar(nodoArbol.props.children, predicado, encontrados);
  }
  return encontrados;
}

const botonOmitir = (raiz) =>
  buscar(raiz, (e) => e.props.children === TEXTO_OMITIR_DESEO_SOS)[0];
const botonContinuar = (raiz) =>
  buscar(raiz, (e) => e.props.type === 'submit')[0];
const enviar = (raiz) => raiz.props.onSubmit({ preventDefault: () => {} });

const html = (props) =>
  renderToStaticMarkup(<NodeInputForm onResponder={() => {}} {...props} />);

let onResponder;

beforeEach(() => {
  onResponder = vi.fn();
});

describe('NodeInputForm con textoOmitir (RF-43 v2.0)', () => {
  it('escala opcional 0–10: pinta la pregunta, la escala y la omisión explícita', () => {
    const salida = html({
      nodo: escala(),
      textoOmitir: TEXTO_OMITIR_DESEO_SOS,
    });

    expect(salida).toContain(PREGUNTA);
    expect(salida).toContain('type="range"');
    expect(salida).toContain('min="0"');
    expect(salida).toContain('max="10"');
    expect(salida).toContain(`>${TEXTO_OMITIR_DESEO_SOS}</button>`);
    // El botón de omitir no envía el formulario.
    expect(salida).toMatch(/<button type="button"[^>]*>Prefiero no responder/);
  });

  it('«Prefiero no responder» llama a onResponder con valor null', () => {
    const raiz = arbol({
      nodo: escala(),
      onResponder,
      textoOmitir: TEXTO_OMITIR_DESEO_SOS,
    });

    botonOmitir(raiz).props.onClick();

    expect(onResponder).toHaveBeenCalledTimes(1);
    expect(onResponder).toHaveBeenCalledWith({
      valor: null,
      textoRespuesta: null,
    });
  });

  it.each([
    [7, '7/10'],
    [0, '0/10'],
    [10, '10/10'],
  ])('«Continuar» con %s envía ese valor (0 no es null)', (valor, texto) => {
    const raiz = arbol(
      { nodo: escala(), onResponder, textoOmitir: TEXTO_OMITIR_DESEO_SOS },
      valor,
    );

    expect(botonContinuar(raiz).props.disabled).toBe(false);
    enviar(raiz);

    expect(onResponder).toHaveBeenCalledWith({ valor, textoRespuesta: texto });
  });

  it('sin valor elegido, «Continuar» está deshabilitado y no omite en silencio', () => {
    const raiz = arbol({
      nodo: escala(),
      onResponder,
      textoOmitir: TEXTO_OMITIR_DESEO_SOS,
    });

    expect(botonContinuar(raiz).props.disabled).toBe(true);
    enviar(raiz);
    expect(onResponder).not.toHaveBeenCalled();
  });

  it('con una petición en curso, ambos botones están deshabilitados y no envían', () => {
    const raiz = arbol({
      nodo: escala(),
      onResponder,
      enviando: true,
      textoOmitir: TEXTO_OMITIR_DESEO_SOS,
    });

    expect(botonOmitir(raiz).props.disabled).toBe(true);
    expect(botonContinuar(raiz).props.disabled).toBe(true);
    botonOmitir(raiz).props.onClick();
    expect(onResponder).not.toHaveBeenCalled();
  });

  it('una escala obligatoria no ofrece omitir', () => {
    const raiz = arbol({
      nodo: escala(true),
      onResponder,
      textoOmitir: TEXTO_OMITIR_DESEO_SOS,
    });

    expect(botonOmitir(raiz)).toBeUndefined();
  });

  it.each([
    [
      'OPCION_UNICA opcional',
      nodo({
        tipo: TIPO_ENTRADA.OPCION_UNICA,
        obligatorio: false,
        opciones: [{ valor: 'a', etiqueta: 'A' }],
      }),
    ],
    [
      'TEXTO_LIBRE opcional',
      nodo({ tipo: TIPO_ENTRADA.TEXTO_LIBRE, obligatorio: false }),
    ],
    ['nodo informativo', nodo(null)],
  ])('%s: no ofrece omitir aunque llegue textoOmitir', (_caso, n) => {
    expect(
      html({ nodo: n, textoOmitir: TEXTO_OMITIR_DESEO_SOS }),
    ).not.toContain(TEXTO_OMITIR_DESEO_SOS);
  });

  it('sin textoOmitir (chat normal) la escala opcional se comporta como antes', () => {
    const raiz = arbol({ nodo: escala(), onResponder });

    expect(botonOmitir(raiz)).toBeUndefined();
    expect(botonContinuar(raiz).props.disabled).toBe(false);
    // «Continuar» sin elegir sigue enviando null, como siempre en el chat.
    enviar(raiz);
    expect(onResponder).toHaveBeenCalledWith({
      valor: null,
      textoRespuesta: null,
    });
    expect(html({ nodo: escala() })).not.toContain(TEXTO_OMITIR_DESEO_SOS);
  });
});
