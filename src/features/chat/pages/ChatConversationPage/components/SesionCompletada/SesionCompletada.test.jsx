import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { SesionCompletada } from './SesionCompletada.jsx';

describe('SesionCompletada (RF-31)', () => {
  const html = renderToStaticMarkup(
    <SesionCompletada
      tituloRef={{ current: null }}
      onVolverInicio={() => {}}
    />,
  );

  it('informa que la sesión terminó y no admite más respuestas', () => {
    expect(html).toContain('¡Terminaste esta unidad!');
    expect(html).toContain('Tus respuestas quedaron guardadas.');
    expect(html).not.toContain('Continuar');
    expect(html).not.toContain('<form');
    expect(html).not.toContain('<input');
  });

  it('el título es enfocable y nombra la región; ofrece volver al inicio', () => {
    expect(html).toContain('aria-labelledby="sesion-completada-titulo"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('Volver al inicio');
  });

  it('si la siguiente unidad ya está abierta ofrece continuar', () => {
    const abierta = renderToStaticMarkup(
      <SesionCompletada
        tituloRef={{ current: null }}
        avance={{ disponible: true }}
        habilitaCierre="2026-12-15T05:00:00.000Z"
      />,
    );

    expect(abierta).toContain('Continuar');
    expect(abierta).toContain('se abre el 15 de diciembre');
  });

  it('usa solo tokens de diseño', () => {
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });
});
