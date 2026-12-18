import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { TeamSettings } from './TeamSettings.jsx';

const switchProps = vi.fn();

vi.mock('@/features/notifications/index.js', () => ({
  NotificationPreferenceSwitch: (props) => {
    switchProps(props);

    return <p>interruptor-notificaciones</p>;
  },
}));
vi.mock('./CoordinatorAccessSettings.jsx', () => ({
  CoordinatorAccessSettings: () => <p>acceso-individual</p>,
}));

describe('TeamSettings', () => {
  it('muestra el interruptor del equipo, sin advertencia al apagar', () => {
    const html = renderToStaticMarkup(<TeamSettings />);

    expect(html).toContain('interruptor-notificaciones');
    expect(switchProps).toHaveBeenCalledWith({ isTeam: true });
    expect(switchProps.mock.calls[0][0]).not.toHaveProperty('warnOnDisable');
  });

  it('conserva el ajuste de acceso individual de la coordinación', () => {
    expect(renderToStaticMarkup(<TeamSettings />)).toContain(
      'acceso-individual',
    );
  });
});
