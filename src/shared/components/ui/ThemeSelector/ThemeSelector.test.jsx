import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ThemeSelector } from './index.js';

const render = (props) =>
  renderToStaticMarkup(
    <ThemeSelector value="SISTEMA" onChange={() => {}} {...props} />,
  );

describe('ThemeSelector', () => {
  it('ofrece las tres opciones bajo la leyenda «Tema»', () => {
    const html = render();

    expect(html).toMatch(/<legend[^>]*>Tema<\/legend>/);
    expect(html.match(/type="radio"/g)).toHaveLength(3);
    expect(html).toContain('>Claro<');
    expect(html).toContain('>Oscuro<');
    expect(html).toContain('>Predeterminado del sistema<');
  });

  it('marca solo la opción activa', () => {
    const html = render({ value: 'OSCURO' });

    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/value="OSCURO" checked=""|checked=""[^>]*value="OSCURO"/);
  });

  it('avisa con el texto del RF si no se pudo guardar', () => {
    const mensaje = 'No fue posible guardar tu preferencia de tema.';

    expect(render()).not.toContain(mensaje);
    expect(render({ errorGuardado: true })).toContain(mensaje);
    // Una sola región viva: evita que el lector repita el aviso.
    expect(render({ errorGuardado: true })).not.toContain('aria-live');
  });
});
