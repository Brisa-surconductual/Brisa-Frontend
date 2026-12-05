import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { useSuggestedWordsCloud } from '../../hooks/useSuggestedWordsCloud.js';

import { SuggestedWordsCloud } from './SuggestedWordsCloud.jsx';

vi.mock('../../hooks/useSuggestedWordsCloud.js', () => ({
  useSuggestedWordsCloud: vi.fn(),
}));

describe('SuggestedWordsCloud', () => {
  it('sin sugerencia no pinta nada', () => {
    useSuggestedWordsCloud.mockReturnValue({ sugerencia: null });

    expect(renderToStaticMarkup(<SuggestedWordsCloud />)).toBe('');
  });

  it('con sugerencia pinta la hoja', () => {
    useSuggestedWordsCloud.mockReturnValue({
      sugerencia: {
        idSugerencia: 's1',
        evento: 'SESION_COMPLETADA',
        palabras: ['calma'],
        maxSeleccion: 3,
      },
    });

    expect(renderToStaticMarkup(<SuggestedWordsCloud />)).toContain('calma');
  });
});
