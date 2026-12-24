import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { ParticipantNarrativeLink } from './ParticipantNarrativeLink.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ParticipantNarrativeLink {...props} />
    </MemoryRouter>,
  );

describe('ParticipantNarrativeLink', () => {
  it('enlaza con el historial por el código auténtico', () => {
    const html = render({ participantCode: 'p-7f3a91c2', authentic: true });

    expect(html).toContain('href="/app/administrativo/participantes/P-7F3A91C2/historial-narrativo"');
    expect(html).toContain('Historial narrativo');
  });

  it.each([
    { participantCode: 'P-7F3A91C2', authentic: false },
    { participantCode: 'seg-123', authentic: true },
  ])('no enlaza con %o', (props) => {
    expect(render(props)).toBe('');
  });
});
