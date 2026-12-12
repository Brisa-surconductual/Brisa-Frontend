import { describe, expect, it, vi } from 'vitest';

import { createThemeStore } from './themeStore.js';

// Navegador falso: el sistema cambia con `cambiarSistema`.
function crearVentana({ guardado = null, oscuro = false, setItem } = {}) {
  const enEscucha = new Set();
  const media = {
    matches: oscuro,
    addEventListener: (_, fn) => enEscucha.add(fn),
    removeEventListener: (_, fn) => enEscucha.delete(fn),
  };
  const root = { setAttribute: vi.fn(), style: {} };

  return {
    enEscucha,
    root,
    cambiarSistema(valor) {
      media.matches = valor;
      enEscucha.forEach((fn) => fn());
    },
    matchMedia: () => media,
    localStorage: {
      getItem: () => guardado,
      setItem: setItem ?? vi.fn(),
    },
    document: { documentElement: root, querySelector: () => null },
  };
}

function iniciar(opciones) {
  const win = crearVentana(opciones);
  const store = createThemeStore();
  const stop = store.start(win);

  return { win, store, stop };
}

describe('themeStore', () => {
  it('sin valor guardado usa el tema del sistema', () => {
    const { store, win } = iniciar({ oscuro: true });

    expect(store.getSnapshot()).toEqual({
      preferencia: 'SISTEMA',
      tema: 'OSCURO',
      errorGuardado: false,
    });
    expect(win.root.style.colorScheme).toBe('dark');
  });

  it('con SISTEMA sigue los cambios del dispositivo y avisa', () => {
    const { store, win } = iniciar();
    const listener = vi.fn();
    store.subscribe(listener);

    win.cambiarSistema(true);

    expect(store.getSnapshot().tema).toBe('OSCURO');
    expect(win.root.style.colorScheme).toBe('dark');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['CLARO', true],
    ['OSCURO', false],
  ])('con %s guardado ignora el sistema', (guardado, oscuro) => {
    const { store, win } = iniciar({ guardado, oscuro: !oscuro });

    win.cambiarSistema(oscuro);

    expect(store.getSnapshot().tema).toBe(guardado);
  });

  it('elegir una opción la aplica y la guarda', () => {
    const { store, win } = iniciar();

    store.setPreferencia('OSCURO');

    expect(store.getSnapshot().tema).toBe('OSCURO');
    expect(win.localStorage.setItem).toHaveBeenCalledWith(
      'brisa.tema',
      'OSCURO',
    );
  });

  it('si no se puede guardar, aplica el tema y expone el error', () => {
    const { store, win } = iniciar({
      setItem: () => {
        throw new Error('lleno');
      },
    });

    store.setPreferencia('OSCURO');

    expect(win.root.style.colorScheme).toBe('dark');
    expect(store.getSnapshot()).toMatchObject({
      preferencia: 'OSCURO',
      errorGuardado: true,
    });
  });

  it('deja un solo listener del sistema y ninguno al detenerse', () => {
    const { store, win, stop } = iniciar();

    store.start(win);
    expect(win.enEscucha.size).toBe(1);

    stop();
    expect(win.enEscucha.size).toBe(0);
  });
});
