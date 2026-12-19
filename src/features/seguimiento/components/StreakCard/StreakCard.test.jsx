import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { interpretStreak } from '../../services/streak.js';
import {
  noStreakCalculation,
  resetByAbsence,
  resetByConsumption,
  streakResponse,
} from '../../test-utils/streakFixtures.js';

import { StreakCard } from './index.js';

const render = (data) => renderToStaticMarkup(<StreakCard view={interpretStreak(data).view} />);

describe('StreakCard (RF-59)', () => {
  it('ACTIVA: título, estado, racha y máximo en una lista de definición', () => {
    const html = render(streakResponse());

    expect(html).toContain('aria-labelledby="racha-titulo"');
    expect(html).toContain('Racha sin vapear</h2>');
    expect(html).toContain('Racha activa');
    expect(html).toMatch(/<dt[^>]*>Racha actual<\/dt><dd[^>]*>5 días<\/dd>/);
    expect(html).toMatch(/<dt[^>]*>Máximo histórico<\/dt><dd[^>]*>9 días<\/dd>/);
    expect(html).toContain('Llevas 5 días sin vapear');
    expect(html).not.toContain('Último reinicio');
  });

  it('EN_PAUSA: estado con texto e ícono, no solo color', () => {
    const html = render(streakResponse({ estado_racha: 'EN_PAUSA' }));

    expect(html).toContain('Racha en pausa');
    expect(html).toContain('está en pausa');
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('SIN_RACHA por consumo: reinicio empático y fecha del último reinicio', () => {
    const html = render(resetByConsumption());

    expect(html).toContain('Racha reiniciada');
    expect(html).toContain('0 días');
    expect(html).toContain('9 días');
    expect(html).toContain('Lo que has logrado no se borra');
    expect(html).toMatch(/Último reinicio: [^<]*5 de diciembre, por un reporte de consumo/);
  });

  it('SIN_RACHA por ausencia prolongada', () => {
    const html = render(resetByAbsence());

    expect(html).toContain('pasaron varios días sin registros');
    expect(html).toContain('por varios días sin registros');
  });

  it('sin cálculo previo: sin cifras, sin reinicio y sin «Último cálculo»', () => {
    const html = render(noStreakCalculation());

    expect(html).toContain('Todavía no hay una racha calculada');
    expect(html).not.toContain('<dl');
    expect(html).not.toContain('0 días');
    expect(html).not.toMatch(/reinici/i);
    expect(html).not.toContain('Último cálculo');
  });

  it('estado de cálculo: fecha en hora de Colombia y aviso con su propia etiqueta', () => {
    const html = render(streakResponse({ estado_indicador: 'ERROR_CALCULO' }));

    expect(html).toContain('aria-label="Estado del cálculo de la racha"');
    expect(html).toContain('Último cálculo:');
    expect(html).toContain('No pudimos actualizar tu racha');
  });

  it('usa tokens y no colores fijos', () => {
    const html = render(streakResponse());

    expect(html).toContain('var(--surface-card)');
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });
});
