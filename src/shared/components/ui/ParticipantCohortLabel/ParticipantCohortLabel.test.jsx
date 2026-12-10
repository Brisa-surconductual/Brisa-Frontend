import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ParticipantCohortLabel } from './ParticipantCohortLabel.jsx';

const render = (props) => renderToStaticMarkup(<ParticipantCohortLabel {...props} />);

describe('ParticipantCohortLabel', () => {
  it('muestra el nombre de la cohorte con su contexto para lector de pantalla', () => {
    const html = render({ cohortName: 'Cohorte 2026-2' });

    expect(html).toContain('<span class="sr-only">Cohorte: </span>');
    expect(html).toContain('Cohorte 2026-2');
  });

  it('muestra «Sin cohorte asignada» cuando no tiene cohorte', () => {
    expect(render({ cohortName: null })).toContain('Sin cohorte asignada');
  });

  it('no pinta nada cuando el dato no ha llegado', () => {
    expect(render({})).toBe('');
  });

  it('el ícono es decorativo: la información va en texto', () => {
    expect(render({ cohortName: 'A' })).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('un nombre largo salta de línea en vez de cortarse', () => {
    const html = render({ cohortName: 'x'.repeat(120) });

    expect(html).toContain('[overflow-wrap:anywhere]');
    expect(html).not.toContain('truncate');
    expect(html).toContain('x'.repeat(120));
  });

  it('admite clases adicionales del contenedor', () => {
    expect(render({ cohortName: 'A', className: 'mt-2' })).toContain('mt-2');
  });
});
