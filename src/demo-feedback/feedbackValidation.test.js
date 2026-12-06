import { describe, expect, it } from 'vitest';

import { validateFeedback } from './feedbackValidation.js';

const base = { satisfaccion: 7, accion: '', comentario: '' };

describe('validateFeedback', () => {
  it('exige calificación entre 1 y 10', () => {
    expect(validateFeedback({ ...base, satisfaccion: null, accion: 'x' }))
      .toHaveProperty('satisfaccion');
  });

  it('exige acción o comentario', () => {
    expect(validateFeedback(base)).toHaveProperty('accion');
    expect(validateFeedback({ ...base, comentario: '  ' })).toHaveProperty(
      'accion',
    );
  });

  it('acepta solo acción o solo comentario', () => {
    expect(validateFeedback({ ...base, accion: 'Crear cuenta' })).toEqual({});
    expect(validateFeedback({ ...base, comentario: 'Bien' })).toEqual({});
  });
});
