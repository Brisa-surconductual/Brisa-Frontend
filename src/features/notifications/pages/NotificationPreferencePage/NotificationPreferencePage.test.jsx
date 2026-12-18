import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../../types/notificationPreferenceText.js';

import { NotificationPreferencePage } from './NotificationPreferencePage.jsx';

const switchProps = vi.fn();

vi.mock('../../components/NotificationPreferenceSwitch/index.js', () => ({
  NotificationPreferenceSwitch: (props) => {
    switchProps(props);

    return <div data-testid="switch" />;
  },
}));

describe('NotificationPreferencePage', () => {
  it('titula la pantalla y pide la advertencia al desactivar (solo estudiante)', () => {
    const html = renderToStaticMarkup(<NotificationPreferencePage />);

    expect(html).toContain('<h1');
    expect(html).toContain(TEXT.pageTitle);
    expect(switchProps).toHaveBeenCalledWith({ warnOnDisable: true });
  });
});
