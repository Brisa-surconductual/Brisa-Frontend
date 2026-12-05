import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';

import { EntrySaved } from './EntrySaved.jsx';

// El equipo se fija en otra zona antes de cargar el componente: así la prueba
// falla si la fecha vuelve a depender del dispositivo.
const zonaOriginal = vi.hoisted(() => {
  const zona = globalThis.process.env.TZ;
  globalThis.process.env.TZ = 'Asia/Tokyo';
  return zona;
});

afterAll(() => {
  if (zonaOriginal === undefined) delete globalThis.process.env.TZ;
  else globalThis.process.env.TZ = zonaOriginal;
});

describe('EntrySaved', () => {
  it('muestra la fecha y la hora de Bogotá, no las del dispositivo', () => {
    const html = renderToStaticMarkup(
      <EntrySaved fechaHoraRegistro="2026-11-29T04:30:00.000Z" />,
    );

    expect(html).toContain('28 de noviembre de 2026');
    expect(html).toContain('11:30');
  });

  it('con una fecha inválida no muestra fecha', () => {
    const html = renderToStaticMarkup(<EntrySaved fechaHoraRegistro="x" />);

    expect(html).not.toContain('Invalid');
  });
});
