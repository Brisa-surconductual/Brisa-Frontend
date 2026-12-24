import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = dirname(fileURLToPath(import.meta.url));
const sources = readdirSync(ROOT, { recursive: true })
  .filter((file) => /\.jsx?$/.test(file) && !file.includes('.test.'))
  .map((file) => [file.replaceAll('\\', '/'), readFileSync(join(ROOT, file), 'utf8')]);

describe('feature gamificacion (M06)', () => {
  it('no importa otra feature (C-ARQ-2)', () => {
    expect(sources.length).toBeGreaterThan(0);
    for (const [file, source] of sources) {
      expect(source, file).not.toMatch(/features\/|\.\.\/administracion/);
    }
  });

  it('solo consulta: su API no escribe (RF-119)', () => {
    for (const [file, source] of sources.filter(([file]) => file.startsWith('api/'))) {
      expect(source, file).not.toMatch(/apiClient\.(post|put|patch|delete)/);
    }
  });
});
