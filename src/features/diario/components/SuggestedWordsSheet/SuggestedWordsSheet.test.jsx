import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { TITULO_SUGERENCIA } from '../../types/diario.js';

import { devolverFoco, escucharCierre } from './cierreHoja.js';
import { SuggestedWordsSheet } from './SuggestedWordsSheet.jsx';

const palabras = [
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
];
const pintar = (evento) =>
  renderToStaticMarkup(
    <SuggestedWordsSheet
      sugerencia={{ idSugerencia: 's1', evento, palabras, maxSeleccion: 3 }}
    />,
  );

describe('SuggestedWordsSheet (RF-49)', () => {
  it.each(Object.entries(TITULO_SUGERENCIA))(
    'título de %s',
    (evento, titulo) => {
      expect(pintar(evento)).toContain(titulo);
    },
  );

  it('es una hoja no modal, con las palabras sin pulsar y sin categoría', () => {
    const html = pintar('INACTIVIDAD_3_DIAS');

    expect(html).toContain('aria-modal="false"');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(8);
    expect(html).not.toMatch(/Categoría|Reconexión/);
    expect(html).toMatch(/disabled=""[^>]*>Escribir/);
    expect(html).toContain('aria-label="Cerrar sugerencia"');
  });
});

describe('cierre de la hoja', () => {
  function preparar() {
    const oyentes = {};
    const documento = {
      addEventListener: (tipo, fn) => (oyentes[tipo] = fn),
      removeEventListener: (tipo) => delete oyentes[tipo],
    };
    const dentro = {};
    const hoja = { contains: (nodo) => nodo === dentro };
    const cerrar = vi.fn();
    const quitar = escucharCierre({ documento, hoja, exento: '#sos', cerrar });
    const nodo = (esSos) => ({ closest: () => (esSos ? {} : null) });

    return { oyentes, cerrar, quitar, dentro, nodo };
  }

  it('un toque fuera cierra; dentro o sobre el SOS no', () => {
    const { oyentes, cerrar, dentro, nodo } = preparar();

    oyentes.click({ target: dentro });
    oyentes.click({ target: nodo(true) });
    expect(cerrar).not.toHaveBeenCalled();
    oyentes.click({ target: nodo(false) });
    expect(cerrar).toHaveBeenCalledTimes(1);
  });

  it('Escape cierra y al quitar no queda ningún oyente', () => {
    const { oyentes, cerrar, quitar } = preparar();

    oyentes.keydown({ key: 'Enter' });
    oyentes.keydown({ key: 'Escape' });
    expect(cerrar).toHaveBeenCalledTimes(1);
    quitar();
    expect(oyentes).toEqual({});
  });

  it('el foco vuelve al origen solo si quedó huérfano', () => {
    const origen = { isConnected: true, focus: vi.fn() };
    const body = {};
    const hoja = { contains: () => false };

    devolverFoco({ documento: { body, activeElement: {} }, hoja, origen });
    expect(origen.focus).not.toHaveBeenCalled();
    devolverFoco({ documento: { body, activeElement: body }, hoja, origen });
    expect(origen.focus).toHaveBeenCalledTimes(1);
  });
});
