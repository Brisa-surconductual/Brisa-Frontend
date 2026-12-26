import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { PUSH_STATUS } from '../../types/pushStatus.js';

import { NOTIFICATIONS_BANNER_TEXT as TEXT } from '../../types/notificationsBannerText.js';

import { EnableNotificationsBanner } from './EnableNotificationsBanner.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <EnableNotificationsBanner
      onActivate={() => {}}
      onDismiss={() => {}}
      {...props}
    />,
  );

describe('EnableNotificationsBanner', () => {
  it.each([PUSH_STATUS.CHECKING, PUSH_STATUS.UNSUPPORTED, PUSH_STATUS.ACTIVE])(
    'no se pinta con el estado %s',
    (status) => {
      expect(render({ status })).toBe('');
    },
  );

  it('invita a activar con dos acciones y el ícono oculto', () => {
    const html = render({ status: PUSH_STATUS.INACTIVE });

    expect(html).toContain(TEXT.inactive.title);
    expect(html).toContain(TEXT.inactive.action);
    expect(html).toContain(TEXT.inactive.later);
    expect(html).toContain('aria-hidden="true"');
  });

  it('tras «Ahora no» se oculta', () => {
    expect(render({ status: PUSH_STATUS.INACTIVE, dismissed: true })).toBe('');
    expect(render({ status: PUSH_STATUS.BLOCKED, dismissed: true })).toBe('');
  });

  it('mientras activa, muestra el botón ocupado y no ofrece «Ahora no»', () => {
    const html = render({ status: PUSH_STATUS.ACTIVATING, dismissed: true });

    expect(html).toContain(TEXT.activating);
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain(TEXT.inactive.later);
  });

  it('un error se anuncia como alerta y permite reintentar aunque se haya descartado', () => {
    const html = render({
      status: PUSH_STATUS.ERROR,
      dismissed: true,
      offline: true,
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain(TEXT.error.offline);
    expect(html).toContain(TEXT.error.retry);
  });

  it('un error distinto de la falta de conexión muestra el texto genérico', () => {
    const html = render({ status: PUSH_STATUS.ERROR });

    expect(html).toContain('role="alert"');
    expect(html).toContain(TEXT.error.generic);
    expect(html).not.toContain(TEXT.error.offline);
  });

  it('bloqueado: explica cómo habilitarlo según la plataforma', () => {
    expect(render({ status: PUSH_STATUS.BLOCKED })).toContain(
      TEXT.blocked.browser,
    );
    expect(render({ status: PUSH_STATUS.BLOCKED, ios: true })).toContain(
      TEXT.blocked.ios,
    );
    expect(render({ status: PUSH_STATUS.BLOCKED })).not.toContain(
      TEXT.inactive.action,
    );
  });

  it('RF-94: al equipo le invita con su propio texto y conserva las dos acciones', () => {
    const html = render({ status: PUSH_STATUS.INACTIVE, isTeam: true });

    expect(html).toContain(TEXT.inactiveTeam.title);
    expect(html).toContain(TEXT.inactiveTeam.action);
    expect(html).toContain(TEXT.inactiveTeam.later);
    expect(html).not.toContain(TEXT.inactive.title);
  });

  it('RF-94: bloqueado e iPhone sin instalar usan los mismos pasos para el equipo', () => {
    expect(
      render({ status: PUSH_STATUS.NEEDS_INSTALL, ios: true, isTeam: true }),
    ).toContain(TEXT.needsInstall.body);
    expect(
      render({ status: PUSH_STATUS.BLOCKED, ios: true, isTeam: true }),
    ).toContain(TEXT.blocked.ios);
  });

  it('en iPhone sin instalar, pide agregar Brisa a la pantalla de inicio', () => {
    const html = render({ status: PUSH_STATUS.NEEDS_INSTALL, ios: true });

    expect(html).toContain(TEXT.needsInstall.title);
    expect(html).toContain(TEXT.needsInstall.understood);
  });
});
