import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const css = readFileSync(
  fileURLToPath(new URL('../../../../styles/tokens.css', import.meta.url)),
  'utf8',
);
const [claro, oscuro] = css.split('[data-theme="dark"]');

const token = (bloque, nombre) =>
  bloque
    .match(new RegExp(`--${nombre}:\\s*(#[0-9a-fA-F]{6})`))?.[1]
    ?.toLowerCase();

// WCAG 2.x: luminancia relativa y razón de contraste.
function luminancia(hex) {
  const canal = (i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// Tono HSL en grados (0 = rojo).
function tono(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const ESTADOS = ['sos-bg', 'sos-bg-hover', 'sos-bg-active', 'sos-bg-disabled'];
// Fondos de página de cada tema (--surface-bg).
const FONDO_CLARO = '#faf9f6';
const FONDO_OSCURO = '#100f0c';
// El tema oscuro solo redefine los colores de fondo y el foco; el texto
// (--sos-text) se hereda del claro.
const tema = (bloque) => (nombre) =>
  token(bloque, nombre) ?? token(claro, nombre);

describe('tokens del botón SOS (RF-43 v2.0)', () => {
  it('paleta fría: índigo #3949AB con texto blanco y sin rojo', () => {
    expect(token(claro, 'sos-bg')).toBe('#3949ab');
    expect(token(claro, 'sos-text')).toBe('#ffffff');
    for (const bloque of [claro, oscuro]) {
      for (const nombre of [...ESTADOS, 'sos-focus-ring']) {
        const h = tono(token(bloque, nombre));
        expect(h, nombre).toBeGreaterThanOrEqual(200);
        expect(h, nombre).toBeLessThanOrEqual(260);
      }
    }
  });

  it.each([
    ['claro', claro],
    ['oscuro', oscuro],
  ])(
    'tema %s: texto e ícono blancos cumplen AA (4.5:1) en todos los estados',
    (_nombre, bloque) => {
      const leer = tema(bloque);
      for (const estado of ESTADOS) {
        expect(
          contraste(leer(estado), leer('sos-text')),
          estado,
        ).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it('el anillo de foco contrasta con el fondo (3:1) en tema claro y oscuro', () => {
    expect(
      contraste(token(claro, 'sos-focus-ring'), FONDO_CLARO),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contraste(token(oscuro, 'sos-focus-ring'), FONDO_OSCURO),
    ).toBeGreaterThanOrEqual(3);
  });

  it('el botón se distingue del fondo (3:1) en ambos temas', () => {
    expect(
      contraste(token(claro, 'sos-bg'), FONDO_CLARO),
    ).toBeGreaterThanOrEqual(3);
    expect(
      contraste(token(oscuro, 'sos-bg'), FONDO_OSCURO),
    ).toBeGreaterThanOrEqual(3);
  });

  it('no altera --danger ni la paleta de los demás botones', () => {
    expect(token(claro, 'danger')).toBe('#c13b30');
    expect(token(claro, 'brand-500')).toBe('#1d8378');
    expect(token(claro, 'info')).toBe('#1e6fa8');
  });
});
