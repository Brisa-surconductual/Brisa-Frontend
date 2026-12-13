import { describe, expect, it } from 'vitest';

import {
  contentLength,
  parseTerms,
  toMessageError,
  toMessagePayload,
  validateMessageForm,
} from './notificationMessages.js';

const valid = { type: 'MOTIVACIONAL', content: 'Hola', moments: [] };

describe('Reglas de la pantalla de mensajes', () => {
  it('cuenta caracteres visibles igual que el servidor', () => {
    expect(contentLength(' \u{1F642}\u{1F642} ')).toBe(2);
    expect(contentLength('   ')).toBe(0);
  });

  it('exige tipo y texto y limita a 160 caracteres', () => {
    expect(validateMessageForm(valid)).toEqual({});
    expect(validateMessageForm({ ...valid, type: '' })).toHaveProperty('type');
    expect(validateMessageForm({ ...valid, content: '  ' })).toHaveProperty(
      'content',
    );
    expect(
      validateMessageForm({ ...valid, content: 'a'.repeat(160) }),
    ).toEqual({});
    expect(
      validateMessageForm({ ...valid, content: 'a'.repeat(161) }),
    ).toHaveProperty('content');
    expect(validateMessageForm({ ...valid, content: 'Hola {x}' })).toHaveProperty(
      'content',
    );
  });

  it('arma el cuerpo del contrato y omite la justificación vacía', () => {
    expect(
      toMessagePayload({
        ...valid,
        content: ' Hola ',
        moments: ['NOCHE'],
        reason: '  ',
      }),
    ).toEqual({
      tipo_mensaje: 'MOTIVACIONAL',
      contenido_mensaje: 'Hola',
      momentos_entrega: ['NOCHE'],
    });
    expect(toMessagePayload({ ...valid, reason: ' Ajuste ' })).toHaveProperty(
      'justificacion_cambio',
      'Ajuste',
    );
  });

  it('toma un término por línea', () => {
    expect(parseTerms('a\n\n  b \r\n')).toEqual(['a', 'b']);
  });

  it('conserva los términos detectados del error', () => {
    const error = toMessageError({
      response: {
        status: 400,
        data: {
          codigo: 'TERMINOS_RESTRINGIDOS',
          mensaje: 'No puede activarse.',
          terminos_detectados: ['vapeo'],
        },
      },
    });

    expect(error).toMatchObject({
      status: 400,
      codigo: 'TERMINOS_RESTRINGIDOS',
      mensaje: 'No puede activarse.',
      terminos: ['vapeo'],
    });
    expect(toMessageError(error)).toBe(error);
    expect(toMessageError(new Error('red'))).toMatchObject({
      codigo: 'SIN_CONEXION',
      terminos: [],
    });
  });
});
