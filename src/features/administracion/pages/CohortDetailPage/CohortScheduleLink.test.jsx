import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { DEMO_COHORTS } from '../../data/cohortDemoData.js';
import { DEMO_PARTICIPANTS } from '../../data/participantDemoData.js';
import { countParticipantsByStatus } from '../../services/participantSummary.js';
import { CohortDetailPage } from './CohortDetailPage.jsx';

const detail = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useCohortDetail.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useCohortDetail: (args) => detail.value ?? actual.useCohortDetail(args),
  };
});

const COHORT_B = Object.freeze({
  ...DEMO_COHORTS[1],
  scheduleId: 'cronograma-b',
  scheduleName: 'Programa 12 semanas',
});
const PARTICIPANTS_B = DEMO_PARTICIPANTS.filter(
  ({ cohortId }) => cohortId === COHORT_B.id,
);

const DETAIL = Object.freeze({
  cohort: COHORT_B,
  participants: PARTICIPANTS_B,
  participationCounts: countParticipantsByStatus(PARTICIPANTS_B),
  isLoading: false,
  loadError: '',
  notFound: false,
  participantsError: '',
  isDemo: false,
  isIntegrationPending: false,
  canManage: true,
  retry: vi.fn(),
  addParticipants: vi.fn(),
  removeParticipant: vi.fn(),
});

function render(changes = {}) {
  detail.value = { ...DETAIL, ...changes };
  return renderToStaticMarkup(
    <MemoryRouter
      initialEntries={[`/app/administrativo/cohortes/${COHORT_B.id}`]}
    >
      <Routes>
        <Route
          path="/app/administrativo/cohortes/:idCohorte"
          element={<CohortDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  ).replaceAll('<!-- -->', '');
}

afterEach(() => {
  detail.value = null;
});

describe('Cronograma de la cohorte (CA-F3-2)', () => {
  it('muestra el cronograma y enlaza a su panel', () => {
    const html = render();

    expect(html).toContain('Cronograma de la cohorte');
    expect(html).toContain('Programa 12 semanas');
    expect(html).toMatch(
      /<a [^>]*href="\/app\/administrativo\/cronograma\/cronograma-b\/panel"[^>]*>.*Ver cronograma<span class="sr-only"> de Cohorte Piloto B<\/span><\/a>/,
    );
  });

  it('codifica el identificador en la ruta', () => {
    expect(render({ cohort: { ...COHORT_B, scheduleId: 'a/b' } })).toContain(
      'href="/app/administrativo/cronograma/a%2Fb/panel"',
    );
  });

  it('sin cronograma asociado no ofrece el enlace', () => {
    const html = render({ cohort: { ...COHORT_B, scheduleId: '', scheduleName: '' } });

    expect(html).toContain('Sin cronograma asociado');
    expect(html).not.toContain('Ver cronograma');
  });

  it('en demostración no enlaza: esos cronogramas no existen en el módulo de cronograma', () => {
    expect(render({ isDemo: true })).not.toContain('Ver cronograma');
  });
});
