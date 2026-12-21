import { describe, expect, it, vi } from 'vitest';

import {
  debeEmitirSesionExpirada,
  emitirSesionExpirada,
  suscribirSesionExpirada,
} from './sesionExpirada.js';

const BASE = 'http://localhost:3000/api/usuarios';
const error401 = (url) => ({ response: { status: 401 }, config: { url } });

describe('evento de sesión expirada', () => {
  it('avisa al suscriptor y deja de avisar tras desuscribirse', () => {
    const alExpirar = vi.fn();
    const desuscribir = suscribirSesionExpirada(alExpirar);

    emitirSesionExpirada();
    desuscribir();
    emitirSesionExpirada();

    expect(alExpirar).toHaveBeenCalledTimes(1);
  });

  it('suscribir dos veces la misma función no duplica el aviso', () => {
    const alExpirar = vi.fn();
    const desuscribir = suscribirSesionExpirada(alExpirar);
    suscribirSesionExpirada(alExpirar);

    emitirSesionExpirada();
    desuscribir();

    expect(alExpirar).toHaveBeenCalledTimes(1);
  });
});

describe('debeEmitirSesionExpirada (R8)', () => {
  it('un 401 de cualquier otra ruta emite', () => {
    expect(
      debeEmitirSesionExpirada(error401(`${BASE}/estadisticas-programa`)),
    ).toBe(true);
    expect(debeEmitirSesionExpirada(error401('/diario/registros?x=1'))).toBe(
      true,
    );
  });

  it.each([
    ['login', `${BASE}/iniciar-sesion`],
    ['sesion/actual', `${BASE}/sesion/actual`],
    ['sessionActivity', `${BASE}/sesion/actividad`],
    ['remoteLogout', `${BASE}/cerrar-sesion`],
    ['remoteLogout con query', `${BASE}/cerrar-sesion?motivo=x`],
  ])('un 401 de %s no emite', (_, url) => {
    expect(debeEmitirSesionExpirada(error401(url))).toBe(false);
  });

  it('otros status, la red y la cancelación no emiten', () => {
    expect(
      debeEmitirSesionExpirada({ response: { status: 403 }, config: {} }),
    ).toBe(false);
    expect(debeEmitirSesionExpirada(new Error('Network Error'))).toBe(false);
    expect(debeEmitirSesionExpirada(undefined)).toBe(false);
  });
});
