import { afterAll, describe, expect, it, vi } from 'vitest';

import { formatearFechaHoraBogota } from './formatearFechaHoraBogota.js';

// Zona distinta de Bogotá: sin `timeZone` en el formato, la prueba falla.
const zonaOriginal = vi.hoisted(() => {
  const zona = globalThis.process.env.TZ;
  globalThis.process.env.TZ = 'Asia/Tokyo';
  return zona;
});

afterAll(() => {
  if (zonaOriginal === undefined) delete globalThis.process.env.TZ;
  else globalThis.process.env.TZ = zonaOriginal;
});

describe('formatearFechaHoraBogota', () => {
  it('la frontera de medianoche cae en días distintos', () => {
    const antes = formatearFechaHoraBogota('2026-11-29T04:30:00.000Z');
    const despues = formatearFechaHoraBogota('2026-11-29T05:10:00.000Z');

    expect(antes).toContain('28 de noviembre');
    expect(antes).toContain('11:30');
    expect(despues).toContain('29 de noviembre');
    expect(despues).toContain('12:10');
  });

  it('una marca inválida no se interpreta', () => {
    expect(formatearFechaHoraBogota('no es fecha')).toBe('');
  });
});
