import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const fromRoot = (path) =>
  fileURLToPath(new URL(`../../../${path}`, import.meta.url));

// Ancho y alto vienen en el bloque IHDR, justo después de la firma PNG.
function pngSize(file) {
  const header = readFileSync(fromRoot(`public/${file}`)).subarray(0, 24);

  expect(header.toString('latin1', 12, 16)).toBe('IHDR');

  return [header.readUInt32BE(16), header.readUInt32BE(20)];
}

// Rutas de íconos tal como las escriben index.html y el manifest.
function referencedIcons(path) {
  const source = readFileSync(fromRoot(path), 'utf8');

  return [
    ...source.matchAll(/(?:href|src)[=:]\s*['"]\/([^'"]+\.(?:png|svg))/g),
  ].map(([, file]) => file);
}

describe('íconos de la app (RF-170)', () => {
  it.each([
    ['badge-96.png', 96],
    ['pwa-192x192-v2.png', 192],
    ['pwa-512x512-v2.png', 512],
    ['maskable-512x512-v2.png', 512],
    ['apple-touch-icon-v2.png', 180],
    ['favicon-32-v2.png', 32],
  ])('%s mide %i px de lado', (file, side) => {
    expect(pngSize(file)).toEqual([side, side]);
  });

  it.each(['index.html', 'vite.config.js'])(
    'los íconos referenciados en %s existen en public/',
    (path) => {
      const icons = referencedIcons(path);

      expect(icons).toHaveLength(3);
      icons.forEach((file) => {
        expect(existsSync(fromRoot(`public/${file}`)), file).toBe(true);
        // Nombre nuevo para que las apps instaladas descarguen el ícono.
        expect(file).toMatch(/-v2\.(png|svg)$/);
      });
    },
  );

  it('el ícono de 512 px no pasa de 100 KB (RF-109)', () => {
    const { size } = statSync(fromRoot('public/pwa-512x512-v2.png'));

    expect(size).toBeLessThanOrEqual(100 * 1024);
  });
});
