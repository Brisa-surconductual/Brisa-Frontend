import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NotificationMessageCard } from './NotificationMessageCard.jsx';

const message = {
  id: 'm1',
  type: 'RECORDATORIO_USO',
  content: '¿Cómo va tu día?',
  state: 'INACTIVO',
  moments: [],
};

const render = (props) =>
  renderToStaticMarkup(
    <NotificationMessageCard message={message} {...props} />,
  );

describe('Tarjeta de mensaje', () => {
  it('un inactivo sin momentos ofrece activar y lo advierte', () => {
    const html = render();

    expect(html).toContain('¿Cómo va tu día?');
    expect(html).toContain('Recordatorio de uso');
    expect(html).toContain('sin momento');
    expect(html).toContain('Inactivo');
    expect(html).toContain('Activar');
    expect(html).not.toContain('Desactivar');
  });

  it('un activo ofrece desactivar y muestra sus momentos', () => {
    const html = render({
      message: {
        ...message,
        state: 'ACTIVO',
        moments: ['MANANA', 'FIN_DE_SEMANA'],
      },
    });

    expect(html).toContain('Mañana, Fin de semana');
    expect(html).toContain('Desactivar');
  });

  it('anuncia los términos que impiden activarlo', () => {
    const html = render({
      error: {
        codigo: 'TERMINOS_RESTRINGIDOS',
        mensaje: 'El mensaje no puede activarse.',
        terminos: ['vapeo', 'humo'],
      },
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain('El mensaje no puede activarse.');
    expect(html).toContain('vapeo, humo');
  });
});
