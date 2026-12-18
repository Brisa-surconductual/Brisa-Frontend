import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../../types/notificationPreferenceText.js';

import { NotificationPreferenceSwitch } from './NotificationPreferenceSwitch.jsx';

vi.mock('../../hooks/useNotificationPreference.js', () => ({
  useNotificationPreference: vi.fn(),
}));

const { useNotificationPreference } =
  await import('../../hooks/useNotificationPreference.js');

const base = {
  enabled: true,
  isLoading: false,
  loadError: null,
  isSaving: false,
  saveError: null,
  notice: null,
  confirmOpen: false,
  toggle: () => {},
  confirmDisable: () => {},
  cancelDisable: () => {},
  retryLoad: () => {},
};

const render = (state, props) => {
  useNotificationPreference.mockReturnValue({ ...base, ...state });

  return renderToStaticMarkup(<NotificationPreferenceSwitch {...props} />);
};

describe('NotificationPreferenceSwitch', () => {
  it('es un interruptor accesible y escribe su estado', () => {
    const html = render({ enabled: true });

    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain(TEXT.on);
  });

  it('apagado lo dice con texto, no solo con el color', () => {
    const html = render({ enabled: false });

    expect(html).toContain('aria-checked="false"');
    expect(html).toContain(TEXT.off);
  });

  it('mientras carga no muestra el interruptor', () => {
    const html = render({ enabled: null, isLoading: true });

    expect(html).not.toContain('role="switch"');
    expect(html).toContain(TEXT.loading);
  });

  it('con error de carga no ofrece un valor inventado', () => {
    const html = render({
      enabled: null,
      loadError: { mensaje: 'Sin datos', codigo: 'X', reintentable: true },
    });

    expect(html).not.toContain('role="switch"');
    expect(html).toContain('Sin datos');
  });

  it('bloquea el interruptor mientras guarda', () => {
    const html = render({ isSaving: true });

    expect(html).toContain('disabled');
    expect(html).toContain(TEXT.saving);
  });

  it('el equipo ve su propia descripción', () => {
    expect(render({}, { isTeam: true })).toContain(TEXT.teamDescription);
    expect(render({})).toContain(TEXT.description);
  });

  it('informa lo que se canceló al guardar', () => {
    expect(render({ notice: TEXT.saved.offCanceled(2) })).toContain(
      '2 avisos pendientes',
    );
  });
});
