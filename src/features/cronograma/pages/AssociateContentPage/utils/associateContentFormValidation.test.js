import { describe, expect, it } from 'vitest';

import {
  hasAssociateContentFormErrors,
  validateAssociateContentForm,
} from './associateContentFormValidation.js';

describe('Validación al asociar un contenido', () => {
  it('solo exige el contenido: las fechas son las de la unidad', () => {
    expect(validateAssociateContentForm({ contentId: 'c-1' })).toEqual({});
    const errors = validateAssociateContentForm({ contentId: '' });
    expect(errors).toEqual({ contentId: 'Selecciona un contenido.' });
    expect(hasAssociateContentFormErrors(errors)).toBe(true);
  });
});
