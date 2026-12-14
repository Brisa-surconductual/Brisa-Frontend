import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { initialTreeDetailState } from '../../utils/treeDetailState.js';
import { NodeEditorForm } from './NodeEditorForm.jsx';

const render = (esSos) =>
  renderToStaticMarkup(
    <NodeEditorForm
      formId="editor-nodo"
      values={initialTreeDetailState.editor.values}
      errors={{}}
      tiposNodo={[]}
      esSos={esSos}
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

  it('el árbol grupal los conserva', () => {
    const html = render(false);

    expect(html).toContain('Contenido asociado');
    expect(html).toContain('Captura de perfil clínico');
  });
});
