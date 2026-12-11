import { describe, expect, it } from 'vitest';

import {
  accessModeErrorMessage,
  confirmationFor,
  otherAccessMode,
} from './accessMode.js';

describe('modalidad de acceso individual', () => {
  it('alterna entre las dos modalidades', () => {
    expect(otherAccessMode('ABIERTA')).toBe('POR_PERMISO');
    expect(otherAccessMode('POR_PERMISO')).toBe('ABIERTA');
  });

  it('al pasar a POR_PERMISO advierte la pérdida inmediata de acceso', () => {
    expect(confirmationFor('POR_PERMISO').description).toMatch(
      /sin permiso.*perderán el acceso de inmediato/i,
    );
    expect(confirmationFor('ABIERTA').description).not.toMatch(/perderán/);
  });

  it('muestra el mensaje del backend o el respaldo por codigo', () => {
    expect(
      accessModeErrorMessage({ codigo: 'CSRF_TOKEN_INVALIDO', mensaje: 'Tal' }),
    ).toBe('Tal');
    expect(
      accessModeErrorMessage({ codigo: 'SIN_PERMISO_CAMBIAR_MODALIDAD' }),
    ).toMatch(/coordinación de psicología/);
    expect(accessModeErrorMessage({ codigo: 'CSRF_TOKEN_INVALIDO' })).toMatch(
      /sesión/,
    );
    expect(accessModeErrorMessage({ codigo: 'SIN_CONEXION' })).toMatch(
      /conexión/,
    );
    expect(accessModeErrorMessage(new Error('x'))).toMatch(/No se pudo/);
  });
});
