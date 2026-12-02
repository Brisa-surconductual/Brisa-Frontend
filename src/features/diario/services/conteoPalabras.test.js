import { describe, expect, it } from 'vitest';

import { aceptaCambio, contarPalabras } from './conteoPalabras.js';
import vectores from './conteoPalabras.vectores.json';

describe('contarPalabras', () => {
  it.each(vectores)('vector: $nombre', ({ texto, palabras }) => {
    expect(contarPalabras(texto)).toBe(palabras);
  });

  it('tolera null y undefined', () => {
    expect(contarPalabras(null)).toBe(0);
    expect(contarPalabras(undefined)).toBe(0);
  });
});

describe('aceptaCambio', () => {
  const cien = Array(100).fill('a').join(' ');

  it('acepta hasta el límite', () => {
    expect(aceptaCambio('', cien, 100)).toBe(true);
  });

  it('rechaza una palabra nueva al llegar al límite', () => {
    expect(aceptaCambio(cien, `${cien} b`, 100)).toBe(false);
  });

  it('rechaza un pegado que supera el límite', () => {
    expect(aceptaCambio('hola', `hola ${cien}`, 100)).toBe(false);
  });

  it('permite editar sin aumentar el conteo', () => {
    expect(aceptaCambio(cien, cien.replace('a', 'zeta'), 100)).toBe(true);
    expect(aceptaCambio(cien, cien.slice(2), 100)).toBe(true);
  });
});
