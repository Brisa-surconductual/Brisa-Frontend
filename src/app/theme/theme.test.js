import { describe, expect, it, vi } from 'vitest';

import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  resolverTema,
} from './theme.js';
import { THEME_COLOR, THEME_STORAGE_KEY } from './themeConstants.js';

const winCon = (getItem) => ({ localStorage: { getItem } });

const lanzar = () => {
  throw new Error('bloqueado');
};

describe('resolverTema', () => {
  // `undefined` = el dispositivo no tiene matchMedia.
  it.each([
    ['CLARO', true, 'CLARO'],
    ['CLARO', false, 'CLARO'],
    ['CLARO', undefined, 'CLARO'],
    ['OSCURO', true, 'OSCURO'],
    ['OSCURO', false, 'OSCURO'],
    ['OSCURO', undefined, 'OSCURO'],
    ['SISTEMA', true, 'OSCURO'],
    ['SISTEMA', false, 'CLARO'],
    ['SISTEMA', undefined, 'CLARO'],
  ])('%s con sistema oscuro %s da %s', (preferencia, oscuro, tema) => {
    expect(resolverTema(preferencia, oscuro)).toBe(tema);
  });
});

describe('leerPreferencia', () => {
  it('lee un valor válido de la clave del tema', () => {
    const getItem = vi.fn(() => 'OSCURO');

    expect(leerPreferencia(winCon(getItem))).toBe('OSCURO');
    expect(getItem).toHaveBeenCalledWith(THEME_STORAGE_KEY);
  });

  it.each([null, 'dark', ''])('usa SISTEMA con %j', (valor) => {
    expect(leerPreferencia(winCon(() => valor))).toBe('SISTEMA');
  });

  it('usa SISTEMA si leer lanza un error', () => {
    expect(leerPreferencia(winCon(lanzar))).toBe('SISTEMA');
  });
});

describe('guardarPreferencia', () => {
  it('guarda con la clave del tema', () => {
    const setItem = vi.fn();

    expect(guardarPreferencia({ localStorage: { setItem } }, 'CLARO')).toBe(
      true,
    );
    expect(setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'CLARO');
  });

  it('informa el error sin lanzar', () => {
    expect(
      guardarPreferencia({ localStorage: { setItem: lanzar } }, 'CLARO'),
    ).toBe(false);
  });
});

describe('aplicarTema', () => {
  it.each([
    ['OSCURO', 'dark'],
    ['CLARO', 'light'],
  ])('aplica %s en <html> y en theme-color', (tema, modo) => {
    const root = { setAttribute: vi.fn(), style: {} };
    const meta = { setAttribute: vi.fn() };

    aplicarTema(tema, { root, meta });

    expect(root.setAttribute).toHaveBeenCalledWith('data-theme', modo);
    expect(root.style.colorScheme).toBe(modo);
    expect(meta.setAttribute).toHaveBeenCalledWith(
      'content',
      THEME_COLOR[tema],
    );
  });
});
