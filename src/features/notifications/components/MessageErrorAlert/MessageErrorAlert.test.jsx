import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { MessageErrorAlert } from './MessageErrorAlert.jsx';

const FALLBACK = 'No fue posible completar la acción. Inténtalo de nuevo.';

const render = (error) =>
  renderToStaticMarkup(<MessageErrorAlert error={error} />);

const rejected = (data) => toApiError({ response: { status: 400, data } });

describe('Aviso de error de una acción sobre mensajes', () => {
  it('sin error no pinta nada', () => {
    expect(render(null)).toBe('');
  });

  it('muestra el mensaje del backend y los términos detectados', () => {
    const html = render(
      rejected({
        codigo: 'TERMINOS_RESTRINGIDOS',
        mensaje: 'Contiene términos restringidos.',
        terminos_detectados: ['vapeo', 'humo'],
      }),
    );

    expect(html).toContain('role="alert"');
    expect(html).toContain('Contiene términos restringidos.');
    expect(html).toContain('Términos detectados: vapeo, humo');
  });

  it.each([
    ['ausente', undefined],
    ['vacío', []],
    ['que no es lista', 'vapeo'],
  ])('con terminos_detectados %s solo muestra el mensaje', (_, terms) => {
    const html = render(
      rejected({ codigo: 'X', mensaje: 'Motivo.', terminos_detectados: terms }),
    );

    expect(html).toContain('Motivo.');
    expect(html).not.toContain('Términos detectados');
  });

  it('sin mensaje del backend conserva su texto de respaldo', () => {
    expect(render(toApiError(new Error('Network Error')))).toContain(FALLBACK);
    expect(render(rejected({ mensaje: '' }))).toContain(FALLBACK);
  });
});
