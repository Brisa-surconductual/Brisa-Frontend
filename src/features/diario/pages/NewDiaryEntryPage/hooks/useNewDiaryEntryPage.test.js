import { describe, expect, it, vi } from 'vitest';

import { useNewDiaryEntryPage } from './useNewDiaryEntryPage.js';

const navigate = vi.hoisted(() => vi.fn());

// React mínimo para entorno node: estado inicial y sin efectos.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (initial) => [
    typeof initial === 'function' ? initial() : initial,
    vi.fn(),
  ],
  useRef: (current) => ({ current }),
  useEffect: () => {},
}));
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/app/estudiante/diario/nueva' }),
}));

describe('useNewDiaryEntryPage (RF-47)', () => {
  it('«Volver al historial» lleva al historial', () => {
    useNewDiaryEntryPage().irAlHistorial();

    expect(navigate).toHaveBeenCalledWith('/app/estudiante/diario');
  });
});
