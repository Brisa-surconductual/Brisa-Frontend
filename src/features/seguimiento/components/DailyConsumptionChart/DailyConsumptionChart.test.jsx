import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { interpretFrequency } from '../../services/consumptionFrequency.js';
import { buildDays, frequencyResponse } from '../../test-utils/consumptionFrequencyFixtures.js';

import { DailyConsumptionChart } from './index.js';

const render = (values) => {
  const { view } = interpretFrequency(
    frequencyResponse(values ? { frecuencias_diarias: buildDays(values) } : {}),
  );
  return renderToStaticMarkup(<DailyConsumptionChart days={view.days} />);
};

const count = (html, text) => html.split(text).length - 1;

describe('DailyConsumptionChart (RF-57)', () => {
  it('dibuja una marca por día con forma distinta según el tipo', () => {
    const html = render();

    expect(count(html, 'data-mark="positive"')).toBe(7);
    expect(count(html, 'data-mark="zero"')).toBe(3);
    expect(count(html, 'data-mark="not-reported"')).toBe(4);
  });

  it('la gráfica es decorativa y no conecta días: sin líneas ni SVG', () => {
    const html = render();

    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('<path');
  });

  it('ofrece una tabla con el valor de cada fecha en texto', () => {
    const html = render();

    expect(html).toContain('<details');
    expect(html).toContain('<caption class="sr-only">Vapeos reportados en los últimos 14 días</caption>');
    expect(count(html, '<th scope="row"')).toBe(14);
    expect(html).toContain('3 vapeos');
    expect(html).toContain('Reportaste cero vapeos');
    expect(html).toContain('Sin reporte');
  });

  it('la leyenda explica cada marca con texto, no solo con color', () => {
    const html = render();

    expect(html).toContain('Barra: vapeos reportados');
    expect(html).toContain('Círculo con 0: reportaste cero');
    expect(html).toContain('Guion: sin reporte');
  });

  it('usa tokens de diseño y no colores fijos', () => {
    const html = render();

    expect(html).toContain('var(--brand-500)');
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });

  it('un día sin reporte nunca aparece como 0 en la tabla', () => {
    const html = render(Array(14).fill(null));

    expect(count(html, 'Sin reporte')).toBe(14);
    expect(html).not.toContain('0 vapeos');
    expect(html).not.toContain('data-mark="zero"');
  });
});
