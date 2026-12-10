import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { AdministrativePauseCard } from './AdministrativePauseCard.jsx';

const PAUSE = Object.freeze({
  idPausaAdministrativa: 'p1',
  estado: 'ACTIVA',
  motivo: 'Motivo QA',
  correoElectronico: 'uno.qa@example.com',
});

const render = (extra = {}) =>
  renderToStaticMarkup(
    <AdministrativePauseCard pause={{ ...PAUSE, ...extra }} />,
  );

describe('AdministrativePauseCard · cohorte del participante', () => {
  it('muestra la cohorte junto al correo, fuera del título', () => {
    const html = render({
      cohorte: { idCohorte: 'c1', nombreCohorte: 'Cohorte 2026-2' },
    });

    expect(html).toContain('uno.qa@example.com</h3>');
    expect(html).toMatch(/uno\.qa@example\.com<\/h3>.*Cohorte 2026-2/);
  });

  it('indica cuando no tiene cohorte', () => {
    expect(render({ cohorte: null })).toContain('Sin cohorte asignada');
  });

  it('no afirma nada si el backend no envía el campo', () => {
    expect(render()).not.toContain('Cohorte');
  });
});
