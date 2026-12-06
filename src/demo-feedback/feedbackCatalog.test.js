import { describe, expect, it } from 'vitest';

import { resolveFeedbackModule } from './feedbackCatalog.js';

describe('resolveFeedbackModule', () => {
  it('usa el prefijo más específico', () => {
    expect(
      resolveFeedbackModule('/app/estudiante/chat/sesion/abc').modulo,
    ).toBe('Chat (M03)');
    expect(resolveFeedbackModule('/app/estudiante').modulo).toBe(
      'Inicio estudiante',
    );
  });

  it('no confunde prefijos parciales', () => {
    expect(resolveFeedbackModule('/app/estudiantes').modulo).toBe(
      'Acceso (M01)',
    );
  });

  it('siempre ofrece la opción general', () => {
    const { acciones } = resolveFeedbackModule('/registro/cuenta');
    expect(acciones.at(-1)).toBe('Navegación general / otro');
  });
});
