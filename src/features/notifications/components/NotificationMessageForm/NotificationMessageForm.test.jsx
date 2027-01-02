import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { NotificationMessageForm } from './NotificationMessageForm.jsx';

// Sin DOM no se puede enviar el formulario: se fuerza el estado de errores,
// que es el único useState que empieza como objeto vacío.
const forced = vi.hoisted(() => ({ errors: null }));
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal();
  return {
    ...react,
    useState: (initial) => {
      const isErrors =
        forced.errors &&
        initial?.constructor === Object &&
        Object.keys(initial).length === 0;
      return react.useState(isErrors ? forced.errors : initial);
    },
  };
});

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

  it('explica la voz de Brisa y la pantalla bloqueada junto al mensaje', () => {
    const html = render();
    const [, ids] = html.match(/<textarea[^>]*aria-describedby="([^"]+)"/);

    expect(ids.split(' ')).toEqual(['ayuda-mensaje', 'contador-mensaje']);
    expect(html.match(/<p id="ayuda-mensaje"[^>]*>([^<]+)</)[1]).toBe(
      'Escribe como Brisa: en primera persona, tuteando y con frases cortas, ' +
        'sin culpa, regaño, presión ni urgencia. El mensaje se ve completo ' +
        'con el celular bloqueado: no menciones vapeo, consumo, recaída, días ' +
        'sin consumo ni estado de ánimo.',
    );
  });

  it('asocia el error del mensaje al campo solo cuando existe', () => {
    const describedBy = (html) =>
      html.match(/<textarea[^>]*aria-describedby="([^"]+)"/)[1].split(' ');

    expect(describedBy(render())).not.toContain('error-mensaje');

    forced.errors = { content: 'Escribe el contenido del mensaje.' };
    const html = render();
    forced.errors = null;

    expect(describedBy(html)).toEqual([
      'ayuda-mensaje',
      'contador-mensaje',
      'error-mensaje',
    ]);
    expect(html).toMatch(
      /<p id="error-mensaje"[^>]*>Escribe el contenido del mensaje\.</,
    );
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
      error: toApiError({
        response: {
          status: 400,
          data: {
            codigo: 'TERMINOS_RESTRINGIDOS',
            mensaje: 'Contiene términos restringidos.',
            terminos_detectados: ['vapeo'],
          },
        },
      }),
    });

    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/);
    expect(html).toContain('Contiene términos restringidos.');
    expect(html).toContain('Términos detectados: vapeo');
  });
});
