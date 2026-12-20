import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { ParticipantTrackingProfilePage } from './ParticipantTrackingProfilePage.jsx';
import { PROFILE_STATUS } from './hooks/useParticipantTrackingProfile.js';

const hook = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useParticipantTrackingProfile.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useParticipantTrackingProfile: (args) => hook.value ?? actual.useParticipantTrackingProfile(args),
  };
});

const BASE = Object.freeze({
  cohort: { id: 'c-1', name: 'Cohorte de prueba' },
  code: 'P-1A2B3C4D',
  profile: null,
  status: PROFILE_STATUS.NO_PROFILE,
  freshness: { stale: false },
  isLoading: false,
  isDemo: false,
  headingRef: { current: null },
  retry: vi.fn(),
});

const DIARY_HREF = 'href="/app/administrativo/participantes/P-1A2B3C4D/diario"';

function render(changes, path = '/app/administrativo/cohortes/c-1/seguimiento/P-1A2B3C4D') {
  hook.value = { ...BASE, ...changes };
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante" element={<ParticipantTrackingProfilePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  hook.value = null;
});

describe('Ficha RF-128 → diario del participante (RF-48, RF-52)', () => {
  it('solo con un código A7 de una fuente real confirmada ofrece «Consultar diario»', () => {
    const html = render({});

    expect(html).toContain(DIARY_HREF);
    expect(html).toContain('Consultar diario');
  });

  it.each([
    ['en la demostración (la ficha real no se consulta)', { isDemo: true, status: PROFILE_STATUS.DEMO_UNAVAILABLE, code: null, profile: null }],
    ['con un código que no es A7', { code: 'PART-0015' }],
    ['sin participante confirmado (acceso denegado)', { status: PROFILE_STATUS.DENIED }],
    ['mientras carga', { isLoading: true }],
  ])('no se ofrece %s', (_, changes) => {
    expect(render(changes)).not.toContain('/participantes/');
  });

  it('nunca usa la referencia opaca de la ruta como código', () => {
    const html = render({ code: null }, '/app/administrativo/cohortes/c-1/seguimiento/seg-0001');

    expect(html).not.toContain('/diario');
    expect(html).not.toContain('Consultar diario');
  });

  it('conserva el acceso a las sesiones del chat', () => {
    expect(render({})).toContain('href="/app/administrativo/chat/participantes/P-1A2B3C4D/sesiones"');
  });
});
