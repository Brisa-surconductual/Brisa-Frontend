import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TITULO_SUGERENCIA } from '../../types/diario.js';

import { SuggestedWordsSheet } from './SuggestedWordsSheet.jsx';

const SUGERENCIA = Object.freeze({
  idSugerencia: 's-1',
  evento: 'INACTIVIDAD_3_DIAS',
  maxSeleccion: 3,
  palabras: [...'abcdefgh'].map((letra, i) => ({
    palabra: `palabra ${letra}`,
    peso: (i % 5) + 1,
  })),
});

const render = (props) =>
  renderToStaticMarkup(
    <SuggestedWordsSheet sugerencia={SUGERENCIA} {...props} />,
  );

describe('SuggestedWordsSheet (RF-49)', () => {
  it('muestra el título del evento y todas las palabras, sin elegir', () => {
    const html = render();

    expect(html).toContain(TITULO_SUGERENCIA.INACTIVIDAD_3_DIAS);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(8);
  });

  it('el tamaño depende del peso', () => {
    const botones = render().match(/<button[^>]*aria-pressed[^>]*>/g);
    const tamanos = botones.map((boton) => boton.match(/--font-size-\w+/)[0]);

    expect(new Set(tamanos).size).toBe(5);
  });

  it('se puede cerrar, y sin palabras no se puede escribir', () => {
    const html = render();
    const escribir = html.slice(html.lastIndexOf('<button'));

    expect(html).toContain('aria-label="Cerrar sugerencia"');
    expect(escribir).toContain('Escribir');
    expect(escribir).toContain('disabled=""');
  });

  it('no es modal: queda por debajo del botón SOS', () => {
    const html = render();

    expect(html).not.toContain('aria-modal');
    expect(html).toContain('z-[25]');
  });

  it('muestra el error del envío', () =>
    expect(
      render({ error: { status: 503, codigo: 'X', mensaje: 'No disponible.' } }),
    ).toContain('No disponible.'));
});
