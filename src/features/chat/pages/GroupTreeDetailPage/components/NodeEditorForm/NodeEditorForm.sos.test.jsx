import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { initialTreeDetailState } from '../../utils/treeDetailState.js';
import { NodeEditorForm } from './NodeEditorForm.jsx';

const render = (esSos, props = {}) =>
  renderToStaticMarkup(
    <NodeEditorForm
      formId="editor-nodo"
      values={initialTreeDetailState.editor.values}
      errors={{}}
      tiposNodo={[]}
      esSos={esSos}
      {...props}
      onChange={() => {}}
      onSubmit={() => {}}
    />,
  );

describe('NodeEditorForm en el flujo SOS (RF-43)', () => {
  it('no ofrece contenido del cronograma ni captura de perfil', () => {
    const html = render(true);

    expect(html).not.toContain('Contenido asociado');
    expect(html).not.toContain('Captura de perfil clínico');
  });

  const inicialSos = {
    ...initialTreeDetailState.editor.values,
    esNodoInicial: true,
    tieneEntrada: true,
    entradaTipo: 'ESCALA',
    entradaObligatorio: false,
    entradaMin: '0',
    entradaMax: '10',
  };
  // Solo el atributo: las clases CSS también contienen «disabled:».
  const deshabilitado = (html, id) =>
    html
      .match(new RegExp(`<[^>]*\\sid="${id}"[^>]*>`))[0]
      .includes(' disabled=""');
  const FIJOS = [
    'nodo-variable',
    'nodo-tiene-entrada',
    'nodo-entrada-tipo',
    'nodo-entrada-min',
    'nodo-entrada-max',
    'nodo-entrada-obligatorio',
    'nodo-inicial',
    'nodo-final',
  ];

  it('en el nodo inicial bloquea la escala, la variable y sus marcas', () => {
    const html = render(true, {
      values: inicialSos,
      bloqueos: { respuesta: true, marcas: true },
    });

    for (const id of FIJOS) expect(deshabilitado(html, id), id).toBe(true);
    expect(deshabilitado(html, 'nodo-texto')).toBe(false);
    expect(deshabilitado(html, 'nodo-entrada-etiqueta-min')).toBe(false);
    expect(html).toContain('pregunta fija del protocolo SOS');
  });

  it('en otro nodo solo impide marcar un segundo inicial', () => {
    const html = render(true, {
      bloqueos: { respuesta: false, marcas: false, inicial: true },
    });

    expect(deshabilitado(html, 'nodo-inicial')).toBe(true);
    expect(deshabilitado(html, 'nodo-final')).toBe(false);
    expect(deshabilitado(html, 'nodo-tiene-entrada')).toBe(false);
  });

  it('el árbol grupal los conserva', () => {
    const html = render(false);

    expect(html).toContain('Contenido asociado');
    expect(html).toContain('Captura de perfil clínico');
  });
});
