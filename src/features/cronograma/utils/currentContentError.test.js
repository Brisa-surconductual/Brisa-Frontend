import { describe, expect, it } from 'vitest';
import { toApiError } from '@/shared/utils/apiError.js';
import { currentContentError } from './currentContentError.js';

const rechazo = (status, message) =>
  toApiError({ response: { status, data: { statusCode: status, message } } });

describe('Diagnóstico del contenido del estudiante', () => {
  // Textos reales de las excepciones 422 del backend; llegan sin `codigo`.
  it.each([
    'El cronograma no tiene unidades temporales definidas.',
    'El cronograma no tiene contenido programado en ninguna de sus unidades temporales.',
  ])('explica el cronograma asignado sin planificación sin presentarlo como contenido vacío: %s', (message) => {
    expect(currentContentError(rechazo(422, message))).toContain(
      'planificación aún no está completa',
    );
  });
  it('no oculta otros errores 422', () => {
    expect(currentContentError(rechazo(422, 'Otro error'))).toContain(
      'No pudimos consultar',
    );
  });
  it('distingue la sesión vencida', () => {
    expect(currentContentError(rechazo(401, 'Sesión inválida.'))).toContain(
      'Tu sesión terminó',
    );
  });
  it('sin conexión usa el mensaje genérico', () => {
    expect(
      currentContentError(toApiError(new Error('Network Error'))),
    ).toContain('No pudimos consultar');
  });
});
