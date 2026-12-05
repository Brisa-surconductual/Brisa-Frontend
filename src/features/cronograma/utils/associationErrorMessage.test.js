import { describe, expect, it } from 'vitest';
import { associationErrorMessage } from './associationErrorMessage.js';
describe('Motivo real del rechazo de asociación', () => {
  it('muestra el motivo 409 enviado por el backend', () =>
    expect(
      associationErrorMessage({
        response: {
          status: 409,
          data: { message: 'La disponibilidad está fuera del rango.' },
        },
      }),
    ).toBe('La disponibilidad está fuera del rango.'));
  // Textos reales de las excepciones 409 del backend de M04.
  it.each([
    ['solapamiento', 'La disponibilidad se solapa con otra asociación existente.'],
    ['fuera de rango', 'La disponibilidad del contenido debe estar dentro del rango de la unidad temporal asignada.'],
    ['contenido ya utilizado', 'Un contenido no puede estar asociado a más de una unidad temporal dentro del mismo cronograma.'],
    ['cronograma activo', 'No se puede modificar un contenido asociado a un cronograma activo.'],
  ])('conserva el mensaje específico de %s', (_caso, message) =>
    expect(
      associationErrorMessage({ response: { status: 409, data: { message } } }),
    ).toBe(message));
  it('distingue la sesión vencida del conflicto', () =>
    expect(associationErrorMessage({ response: { status: 401 } })).toContain(
      'Tu sesión terminó',
    ));
});
