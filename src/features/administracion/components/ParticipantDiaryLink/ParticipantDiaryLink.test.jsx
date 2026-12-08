import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { getParticipantDiaryPath } from '../../utils/participantDiaryRoutes.js';

import { ParticipantDiaryLink } from './ParticipantDiaryLink.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ParticipantDiaryLink {...props} />
    </MemoryRouter>,
  );

describe('ParticipantDiaryLink (RF-48, RF-52)', () => {
  it('con un código A7 auténtico enlaza a la consulta del diario', () => {
    const html = render({ participantCode: 'P-1A2B3C4D', authentic: true });

    expect(html).toContain('href="/app/administrativo/participantes/P-1A2B3C4D/diario"');
    expect(html).toContain('Consultar diario');
  });

  it.each([
    ['no auténtico (demostración)', { participantCode: 'P-1A2B3C4D', authentic: false }],
    ['referencia opaca seg-…', { participantCode: 'seg-0001', authentic: true }],
    ['UUID del estudiante', { participantCode: '0aa349a2-dbea-4d21-b29b-d0bd018ce675', authentic: true }],
    ['código ficticio', { participantCode: 'PART-0015', authentic: true }],
    ['sin código', { participantCode: null, authentic: true }],
  ])('no se ofrece con %s', (_, props) => {
    expect(render(props)).toBe('');
  });

  it('la ruta solo admite seudónimos A7 normalizados', () => {
    expect(getParticipantDiaryPath(' p-1a2b3c4d ')).toBe('/app/administrativo/participantes/P-1A2B3C4D/diario');
    expect(getParticipantDiaryPath('P-1A2B3C4D/../x')).toBeNull();
  });
});
