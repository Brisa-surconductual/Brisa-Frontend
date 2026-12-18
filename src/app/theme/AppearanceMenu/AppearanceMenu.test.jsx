import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { AppearanceMenu, AppearanceSheet } from './AppearanceMenu.jsx';

describe('AppearanceMenu', () => {
  it('cerrada solo muestra el botón «Apariencia» de 44 px', () => {
    const html = renderToStaticMarkup(<AppearanceMenu />);

    expect(html).toMatch(/<button[^>]*aria-label="Apariencia"/);
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('size-[44px]');
    expect(html).not.toContain('<dialog');
  });

  it('la hoja tiene nombre, botón de cerrar y el selector', () => {
    const html = renderToStaticMarkup(<AppearanceSheet onClose={() => {}} />);
    const titulo = html.match(/<h2 id="([^"]+)"[^>]*>Apariencia<\/h2>/);

    expect(html).toContain(`aria-labelledby="${titulo[1]}"`);
    expect(html).toContain('aria-label="Cerrar"');
    expect(html.match(/type="radio"/g)).toHaveLength(3);
  });
});
