import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { useGuiasOpcionales } from './hooks/useGuiasOpcionales.js';
import { useNewDiaryEntryPage } from './hooks/useNewDiaryEntryPage.js';
import { NewDiaryEntryPage } from './NewDiaryEntryPage.jsx';

vi.mock('./hooks/useGuiasOpcionales.js', () => ({
  useGuiasOpcionales: vi.fn(),
}));
vi.mock('./hooks/useNewDiaryEntryPage.js', () => ({
  useNewDiaryEntryPage: vi.fn(),
}));

const pintar = (texto, guias = [{ texto: 'Guía de prueba 1' }]) => {
  useGuiasOpcionales.mockReturnValue(guias);
  useNewDiaryEntryPage.mockReturnValue({
    carga: { estado: 'listo', estados: [] },
    errores: {},
    texto,
    palabras: 0,
    limite: 100,
  });
  return renderToStaticMarkup(<NewDiaryEntryPage />);
};

describe('NewDiaryEntryPage · guías opcionales', () => {
  it('con el campo vacío el panel llega abierto', () => {
    expect(pintar('')).toContain('<details open=""');
  });

  it('con texto, aunque sean solo espacios, llega colapsado', () => {
    for (const texto of ['Hola', '  ']) {
      const html = pintar(texto);
      expect(html).toContain('<details');
      expect(html).not.toContain('<details open');
    }
  });

  it('sin guías se pinta el formulario sin panel', () => {
    const html = pintar('', []);
    expect(html).toContain('Guardar entrada');
    expect(html).not.toContain('<details');
  });
});
