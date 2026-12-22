import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ChatNodeMessage } from './ChatNodeMessage.jsx';

const render = (bloques, props = {}) =>
  renderToStaticMarkup(<ChatNodeMessage nodo={{ bloques }} {...props} />);

const BRISA = '<span class="sr-only">Brisa: </span>';
const INSTRUCCION =
  'Inhala por la nariz contando hasta 4.\nExhala lentamente <b>6</b>.';
const INSTRUCCION_ESCAPADA =
  'Inhala por la nariz contando hasta 4.\nExhala lentamente &lt;b&gt;6&lt;/b&gt;.';

describe('ChatNodeMessage (RF-26)', () => {
  it('pinta el texto idéntico, con saltos de línea, y escapa el HTML (CA-26-3)', () => {
    const texto = '  Dijo “hola”\nOtra línea <b>hola</b> ';
    const html = render([{ orden: 1, tipo: 'TEXTO', texto }]);

    expect(html).toContain(
      '  Dijo “hola”\nOtra línea &lt;b&gt;hola&lt;/b&gt; ',
    );
    expect(html).not.toContain('<b>');
  });

  it('una IMAGEN expone su textoAlternativo como alt (CA-26-4)', () => {
    const html = render([
      {
        orden: 1,
        tipo: 'IMAGEN',
        url: 'https://example.test/a.png',
        textoAlternativo: 'Escala ilustrada',
      },
    ]);

    expect(html).toContain('alt="Escala ilustrada"');
    expect(html).toContain('loading="lazy"');
  });

  it('sin textoAlternativo, el nombre accesible es el del tipo (D18)', () => {
    const url = 'https://example.test/r';
    const html = render([
      { orden: 1, tipo: 'IMAGEN', url, textoAlternativo: null },
      { orden: 2, tipo: 'GIF', url },
      { orden: 3, tipo: 'VIDEO', url },
      { orden: 4, tipo: 'AUDIO', url },
      { orden: 5, tipo: 'DOCUMENTO', url },
    ]);

    expect(html).toContain('alt="Imagen"');
    expect(html).toContain('alt="Imagen animada"');
    expect(html).toContain('aria-label="Video"');
    expect(html).toContain('aria-label="Audio"');
    expect(html).toContain('>Documento</span>');
  });

  it('un recurso no disponible muestra el aviso y el resto sigue (CA-26-5)', () => {
    const html = render([
      { orden: 1, tipo: 'TEXTO', texto: 'Antes' },
      {
        orden: 2,
        tipo: 'VIDEO',
        url: 'https://example.test/v.mp4',
        textoAlternativo: 'Respiración guiada',
        noDisponible: true,
      },
      { orden: 3, tipo: 'INSTRUCCION', texto: 'Después' },
    ]);

    // RF-33 v1.1 (D16): el aviso de un VIDEO usa el texto de fallo de carga.
    expect(html).toContain('No fue posible cargar el contenido multimedia.');
    expect(html).toContain('Respiración guiada');
    expect(html).not.toContain('<video');
    expect(html).toContain('Antes');
    expect(html).toContain('Después');
  });

  it('un multimedia sin url muestra el aviso directamente (D14)', () => {
    const html = render([{ orden: 1, tipo: 'AUDIO', url: null }]);

    expect(html).toContain('No fue posible cargar el contenido multimedia.');
    expect(html).not.toContain('<audio');
  });

  it('una URL que no es https muestra el aviso', () => {
    const html = render([
      { orden: 1, tipo: 'DOCUMENTO', url: 'javascript:alert(1)' },
    ]);

    expect(html).toContain('No fue posible cargar el contenido multimedia.');
    expect(html).not.toContain('href=');
  });

  it('un DOCUMENTO abre en pestaña nueva con rel seguro', () => {
    const html = render([
      { orden: 1, tipo: 'DOCUMENTO', url: 'https://example.test/d.pdf' },
    ]);

    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('Abrir documento');
  });

  it('por defecto (chat RF-26) la INSTRUCCION sigue como texto secundario, sin burbuja', () => {
    const html = render([
      { orden: 1, tipo: 'INSTRUCCION', texto: INSTRUCCION },
    ]);

    expect(html).toContain(INSTRUCCION_ESCAPADA);
    expect(html).toContain('text-[var(--text-secondary)]');
    expect(html).not.toContain(BRISA);
    expect(html).not.toContain('rounded-bl-[var(--radius-sm)]');
  });

  it('con instruccionEnBurbuja la INSTRUCCION usa la misma burbuja que el TEXTO', () => {
    const conBurbuja = render(
      [{ orden: 1, tipo: 'INSTRUCCION', texto: INSTRUCCION }],
      { instruccionEnBurbuja: true },
    );
    const comoTexto = render([{ orden: 1, tipo: 'TEXTO', texto: INSTRUCCION }]);

    // Mismo marcado que un TEXTO: icono, fondo, bordes y tipografía.
    expect(conBurbuja).toBe(comoTexto);
    expect(conBurbuja).toContain(`${BRISA}${INSTRUCCION_ESCAPADA}`);
    expect(conBurbuja).toContain('whitespace-pre-line');
    expect(conBurbuja).not.toContain('<b>');
  });

  it('instruccionEnBurbuja no cambia TEXTO ni los multimedia', () => {
    const bloques = [
      { orden: 1, tipo: 'TEXTO', texto: 'Antes' },
      {
        orden: 2,
        tipo: 'IMAGEN',
        url: 'https://example.test/a.png',
        textoAlternativo: 'Respiración',
      },
      { orden: 3, tipo: 'AUDIO', url: null },
    ];

    expect(render(bloques, { instruccionEnBurbuja: true })).toBe(
      render(bloques),
    );
  });

  it('un tipo desconocido no se pinta y no hay emojis', () => {
    const html = render([{ orden: 1, tipo: 'OTRO', texto: 'Oculto' }]);

    expect(html).not.toContain('Oculto');
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
