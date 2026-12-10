import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { TemporalInformationSummary } from './TemporalInformationSummary.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <TemporalInformationSummary
      participantName="uno.qa@example.com"
      {...props}
    />,
  );

describe('TemporalInformationSummary · cohorte del participante', () => {
  it('muestra la cohorte en la cabecera, bajo el participante', () => {
    expect(render({ cohortName: 'Cohorte 2026-2' })).toMatch(
      /uno\.qa@example\.com<\/h2>.*Cohorte 2026-2.*<dl/,
    );
  });

  it('indica cuando no tiene cohorte', () => {
    expect(render({ cohortName: null })).toContain('Sin cohorte asignada');
  });

  it('no afirma nada sin el dato', () => {
    expect(render({})).not.toContain('Cohorte');
  });
});
