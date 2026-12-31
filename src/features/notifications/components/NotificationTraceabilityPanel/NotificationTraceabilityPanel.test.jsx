import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { describeTraceability } from '../../services/notificationTraceability.js';

import { NotificationTraceabilityPanel } from './NotificationTraceabilityPanel.jsx';

const hook = vi.hoisted(() => ({ value: null }));

vi.mock('../../hooks/useNotificationTraceability.js', () => ({
  useNotificationTraceability: () => hook.value,
}));

function render(changes) {
  hook.value = {
    form: { from: '2026-12-01', to: '2026-12-14' },
    rangeError: '',
    report: null,
    isLoading: false,
    error: null,
    setDate: () => {},
    submit: () => {},
    retry: () => {},
    ...changes,
  };

  return renderToStaticMarkup(<NotificationTraceabilityPanel />);
}

const report = (changes) =>
  describeTraceability({
    periodo: { fecha_inicio: '2026-12-01', fecha_fin: '2026-12-14' },
    total: 3,
    por_estado: { ENTREGADA: 2, FALLIDA: 1 },
    por_causa: { PUSH_RECHAZADO: 1 },
    por_tipo: { MOTIVACIONAL: 3 },
    ...changes,
  });

describe('Panel de trazabilidad', () => {
  it('tiene el filtro de fechas y el botón Consultar', () => {
    const html = render();

    expect(html.match(/type="date"/g)).toHaveLength(2);
    expect(html).toContain('value="2026-12-01"');
    expect(html).toContain('type="submit"');
    expect(html).toContain('Consultar');
  });

  it('no deja elegir fechas posteriores a hoy en Bogotá', () => {
    vi.useFakeTimers({ now: new Date('2027-01-01T04:59:00Z') });
    const html = render();
    vi.useRealTimers();

    expect(html.match(/max="2026-12-31"/g)).toHaveLength(2);
  });

  it('muestra la carga sin resultados', () => {
    const html = render({ isLoading: true });

    expect(html).toContain('Cargando totales');
    expect(html).not.toContain('Total:');
  });

  it('muestra los totales con texto en español', () => {
    const html = render({ report: report() });

    expect(html).toContain('Total: 3');
    expect(html).toContain('Del 01/12/2026 al 14/12/2026');
    expect(html).toContain('Entregadas');
    expect(html).toContain('El servicio de envío rechazó el aviso');
    expect(html).toContain('Motivacional');
  });

  it('en un periodo sin registros muestra cero y lo explica', () => {
    const html = render({
      report: report({
        total: 0,
        por_estado: { ENTREGADA: 0 },
        por_causa: {},
        por_tipo: {},
      }),
    });

    expect(html).toContain('Total: 0');
    expect(html).toContain('No hay notificaciones registradas');
    expect(html).toContain('Entregadas');
    expect(html).not.toContain('Por causa');
  });

  it('ofrece reintentar si la consulta falla', () => {
    const html = render({
      error: { mensaje: '', codigo: 'SIN_CONEXION', reintentable: true },
    });

    expect(html).toContain('Reintentar');
    expect(html).not.toContain('Total:');
  });

  it('avisa de un periodo mal escrito', () => {
    expect(render({ rangeError: 'Elige las dos fechas.' })).toContain(
      'Elige las dos fechas.',
    );
  });
});
