import { describe, expect, it } from 'vitest';
import { toApiError } from '@/shared/utils/apiError.js';
import { associationErrorMessage } from './associationErrorMessage.js';

const rechazo = (status, message) =>
  toApiError({ response: { status, data: { statusCode: status, message } } });

describe('Motivo real del rechazo de asociación', () => {
  it('muestra el motivo 409 enviado por el backend', () =>
    expect(
      associationErrorMessage(
        rechazo(409, 'La disponibilidad está fuera del rango.'),
      ),
    ).toBe('La disponibilidad está fuera del rango.'));
  // Textos reales de las excepciones 409 del backend de M04.
  it.each([
    ['solapamiento', 'La disponibilidad se solapa con otra asociación existente.'],
    ['fuera de rango', 'La disponibilidad del contenido debe estar dentro del rango de la unidad temporal asignada.'],
    ['contenido ya utilizado', 'Un contenido no puede estar asociado a más de una unidad temporal dentro del mismo cronograma.'],
    ['cronograma activo', 'No se puede modificar un contenido asociado a un cronograma activo.'],
  ])('conserva el mensaje específico de %s', (_caso, message) =>
    expect(
      associationErrorMessage(rechazo(409, message)),
    ).toBe(message));
  it('distingue la sesión vencida del conflicto', () =>
    expect(associationErrorMessage(rechazo(401, 'Sesión inválida.'))).toContain(
      'Tu sesión terminó',
    ));
  it.each([400, 403, 404, 422])('muestra el mensaje de un %i', (status) =>
    expect(associationErrorMessage(rechazo(status, ['Uno.', 'Dos.']))).toBe(
      'Uno. Dos.',
    ));
  it.each([
    ['4xx sin mensaje', rechazo(409, undefined)],
    ['5xx', rechazo(500, 'Internal server error')],
    ['sin conexión', toApiError(new Error('Network Error'))],
    ['error local', new Error('x is undefined')],
  ])('usa el alternativo con %s', (_caso, error) =>
    expect(associationErrorMessage(error, 'Alternativo.')).toBe('Alternativo.'));
});
