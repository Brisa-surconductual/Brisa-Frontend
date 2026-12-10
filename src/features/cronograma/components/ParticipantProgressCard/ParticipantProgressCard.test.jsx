import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ParticipantProgressCard } from './ParticipantProgressCard.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <ParticipantProgressCard participantName="uno.qa@example.com" {...props} />,
  );

describe('ParticipantProgressCard · cohorte del participante', () => {
  it('muestra la cohorte', () => {
    expect(render({ cohortName: 'Cohorte 2026-2' })).toContain(
      'Cohorte 2026-2',
    );
  });

  it('indica cuando no tiene cohorte', () => {
    expect(render({ cohortName: null })).toContain('Sin cohorte asignada');
  });

  it('no afirma nada sin el dato', () => {
    expect(render({})).not.toContain('Cohorte');
  });
});
