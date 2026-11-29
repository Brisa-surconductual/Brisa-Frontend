import { afterEach, describe, expect, it, vi } from 'vitest';

// ADR-0002: el hook se prueba sustituyendo useSyncExternalStore.
vi.mock('react', () => ({
  useSyncExternalStore: (suscribir, leer, leerServidor) => {
    const cancelar = suscribir(() => {});
    cancelar();
    return globalThis.window ? leer() : leerServidor();
  },
}));

const { useLienzoApaisado, PROPORCION_APAISADA, PROPORCION_VERTICAL } =
  await import('./useLienzoApaisado.js');

afterEach(() => {
  delete globalThis.window;
});

describe('useLienzoApaisado', () => {
  it('sin ventana (servidor) usa la proporción apaisada', () =>
    expect(useLienzoApaisado()).toBe(PROPORCION_APAISADA));

  it.each([
    [true, PROPORCION_APAISADA],
    [false, PROPORCION_VERTICAL],
  ])('pantalla ancha=%s → %s', (matches, esperada) => {
    globalThis.window = {
      matchMedia: () => ({
        matches,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
    };
    expect(useLienzoApaisado()).toBe(esperada);
  });
});
