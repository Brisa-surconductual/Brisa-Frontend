import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NarrativeHistoryView } from './NarrativeHistoryView.jsx';

const entry = {
  id: '1',
  title: 'Avance de capítulo',
  when: '19 dic 2026, 10:00',
  resource: null,
  changes: [{ label: 'Fase', before: 'Inicio', after: 'Desarrollo' }],
};

const history = {
  entries: [entry],
  total: 1,
  isLoading: false,
  error: null,
  pageIndex: 0,
  pageCount: 1,
  range: { from: 1, to: 1 },
  retry: () => {},
  goTo: () => {},
  apply: () => {},
};

const render = (changes = {}, props = {}) =>
  renderToStaticMarkup(<NarrativeHistoryView history={{ ...history, ...changes }} {...props} />);

describe('NarrativeHistoryView (RF-119)', () => {
  it('lista cada cambio con su fecha y sus valores', () => {
    const html = render();

    expect(html).toContain('Avance de capítulo');
    expect(html).toContain('19 dic 2026, 10:00');
    expect(html).toContain('Fase: Inicio → Desarrollo');
  });

  it('ofrece el filtro por tipo solo donde aplica', () => {
    expect(render({}, { withType: true })).toContain('Tipo de evento');
    expect(render()).not.toContain('Tipo de evento');
  });

  it('anuncia la carga', () => {
    expect(render({ isLoading: true, entries: [] })).toContain('Cargando el historial');
  });

  it('muestra el estado vacío', () => {
    expect(render({ entries: [], total: 0 })).toContain('No hay cambios registrados');
  });

  it('sin permiso muestra el mensaje y no ofrece reintentar', () => {
    const html = render({
      entries: [],
      error: { kind: 'denied', title: 'Acceso denegado', message: 'Se requiere permiso.', retryable: false },
    });

    expect(html).toContain('Se requiere permiso.');
    expect(html).not.toContain('Reintentar');
    expect(html).not.toContain('No hay cambios registrados');
  });

  it('ante un fallo del servidor ofrece reintentar', () => {
    const html = render({
      entries: [],
      error: { kind: 'failed', title: 'Historial no disponible', message: 'Caído.', retryable: true },
    });

    expect(html).toContain('Reintentar');
  });

  it('pagina solo cuando hay más de una página', () => {
    expect(render()).not.toContain('Paginación del historial');
    expect(render({ total: 25, pageCount: 2, range: { from: 1, to: 20 } })).toContain(
      'Paginación del historial',
    );
  });
});
