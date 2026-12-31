import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { NotificationContentPage } from './NotificationContentPage.jsx';

const bank = vi.hoisted(() => ({ value: null }));
const traceability = vi.hoisted(() => vi.fn());

vi.mock('../../hooks/useNotificationTraceability.js', () => ({
  useNotificationTraceability: traceability,
}));
vi.mock('./hooks/useMessageBank.js', () => ({
  useMessageBank: () => bank.value,
}));
vi.mock('./hooks/useRestrictedTerms.js', () => ({
  useRestrictedTerms: () => ({}),
}));
vi.mock('./hooks/useNotificationSettings.js', () => ({
  useNotificationSettings: () => ({ errors: {} }),
}));

function render(changes) {
  bank.value = {
    filters: { type: '', state: '' },
    offset: 0,
    items: [],
    total: 0,
    isLoading: false,
    loadError: null,
    retry: () => {},
    form: null,
    saving: false,
    formError: null,
    busyId: null,
    actionError: null,
    pendingDeactivation: null,
    notice: '',
    ...changes,
  };

  return renderToStaticMarkup(<NotificationContentPage />);
}

describe('Página de notificaciones', () => {
  it('tiene las cuatro pestañas, con una sola en el tabulador', () => {
    const html = render();

    expect(html).toContain('Mensajes');
    expect(html).toContain('Términos restringidos');
    expect(html).toContain('Horarios y límites');
    expect(html).toContain('Trazabilidad');
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html.match(/tabindex="-1"/g)).toHaveLength(3);
  });

  it('no consulta la trazabilidad si su pestaña no está abierta', () => {
    render();

    expect(traceability).not.toHaveBeenCalled();
  });

  it('distingue la carga de la lista vacía', () => {
    expect(render({ isLoading: true })).toContain('Cargando mensajes');
    expect(render({ isLoading: true })).not.toContain('No hay mensajes');
    expect(render()).toContain('No hay mensajes');
  });

  it('conserva la lista mientras la vuelve a consultar', () => {
    const html = render({
      isLoading: true,
      items: [
        {
          id: 'm1',
          type: 'MOTIVACIONAL',
          content: 'Sigue visible',
          state: 'ACTIVO',
          moments: ['NOCHE'],
        },
      ],
      total: 1,
    });

    expect(html).toContain('Sigue visible');
    expect(html).toContain('Cargando mensajes');
  });

  it('ofrece reintentar si la consulta falla', () => {
    const html = render({
      loadError: {
        codigo: 'SIN_CONEXION',
        mensaje: '',
        reintentable: true,
        terminos: [],
      },
    });

    expect(html).toContain('Reintentar');
    expect(html).not.toContain('No hay mensajes');
  });

  it('pagina cuando hay más de una página', () => {
    const html = render({
      items: [
        {
          id: 'm1',
          type: 'MOTIVACIONAL',
          content: 'Hola',
          state: 'ACTIVO',
          moments: ['NOCHE'],
        },
      ],
      total: 45,
      offset: 20,
    });

    expect(html).toContain('Página 2 de 3');
  });
});
