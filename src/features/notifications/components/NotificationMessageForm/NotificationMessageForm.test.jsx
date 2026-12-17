import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NotificationMessageForm } from './NotificationMessageForm.jsx';

const render = (props) =>
  renderToStaticMarkup(<NotificationMessageForm {...props} />);

describe('Formulario de mensaje', () => {
  it('ofrece los seis tipos, los cuatro momentos y el contador', () => {
    const html = render();

    expect(html.match(/<option value="[A-Z_]+"/g)).toHaveLength(6);
    expect(html.match(/type="checkbox"/g)).toHaveLength(4);
    expect(html).toContain('0/160');
    expect(html).toContain('Nuevo mensaje');
  });

  it('carga el mensaje que se edita', () => {
    const html = render({
      initialValues: {
        type: 'MOTIVACIONAL',
        content: 'Hola \u{1F642}',
        moments: ['NOCHE'],
      },
    });

    expect(html).toContain('6/160');
    expect(html).toContain('Editar mensaje');
  });

  it('deshabilita Guardar mientras guarda y muestra el error del servidor', () => {
    const html = render({
      saving: true,
      error: {
        codigo: 'TERMINOS_RESTRINGIDOS',
        mensaje: 'Contiene términos restringidos.',
        terminos: ['vapeo'],
      },
    });

    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/);
    expect(html).toContain('Contiene términos restringidos.');
    expect(html).toContain('vapeo');
  });
});
