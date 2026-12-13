import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { RestrictedTermsEditor } from './RestrictedTermsEditor.jsx';

const render = (props) =>
  renderToStaticMarkup(<RestrictedTermsEditor value="vapeo" {...props} />);

describe('Editor de términos restringidos', () => {
  it('muestra la lista y aclara que no es retroactiva', () => {
    const html = render();

    expect(html).toContain('>vapeo</textarea>');
    expect(html).toContain('no se desactivan solos');
  });

  it('lista los mensajes activos afectados con sus términos', () => {
    const html = render({
      affected: [{ id: 'm1', content: 'Un paso a la vez.', terms: ['paso'] }],
    });

    expect(html).toContain('Un paso a la vez.');
    expect(html).toContain('paso');
    expect(html).toContain('1 mensaje activo');
  });

  it('permite editar o desactivar cada mensaje afectado', () => {
    const html = render({
      affected: [{ id: 'm1', content: 'Un paso a la vez.', terms: ['paso'] }],
      actionError: {
        id: 'm1',
        error: { mensaje: 'No fue posible guardar.', terminos: [] },
      },
    });

    expect(html).toContain('>Editar</button>');
    expect(html).toContain('>Desactivar</button>');
    expect(html).toContain('No fue posible guardar.');
  });
});
