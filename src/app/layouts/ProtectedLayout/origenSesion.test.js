import { beforeEach, describe, expect, it } from 'vitest';

import {
  consumirOrigenSesion,
  leerOrigenSesion,
  observarSesion,
} from './origenSesion.js';

beforeEach(consumirOrigenSesion);

describe('origen de la sesión (RF-49)', () => {
  it('una sesión rehidratada es REAPERTURA', () => {
    observarSesion({ isLoading: true, isAuthenticated: false });
    observarSesion({ isLoading: false, isAuthenticated: true });

    expect(leerOrigenSesion()).toBe('REAPERTURA');
  });

  it('tras una pantalla sin sesión es LOGIN, una sola vez', () => {
    observarSesion({ isLoading: false, isAuthenticated: false });

    expect(leerOrigenSesion()).toBe('LOGIN');
    expect(leerOrigenSesion()).toBe('LOGIN');
    consumirOrigenSesion();
    expect(leerOrigenSesion()).toBe('REAPERTURA');
  });
});
