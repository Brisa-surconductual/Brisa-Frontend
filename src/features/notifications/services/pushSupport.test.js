import { describe, expect, it } from 'vitest';

import { PUSH_STATUS } from '../types/pushStatus.js';

import { getInitialPushStatus, isIos, isStandalone } from './pushSupport.js';

const KEY = 'clave-vapid';

function browser({
  permission = 'default',
  userAgent = 'Mozilla/5.0 (Linux; Android 14) Chrome/130',
  standalone = false,
  push = true,
  worker = true,
  notification = true,
  platform = 'Linux armv81',
  maxTouchPoints = 5,
} = {}) {
  const win = {
    navigator: {
      userAgent,
      platform,
      maxTouchPoints,
      ...(worker && { serviceWorker: {} }),
    },
    matchMedia: () => ({ matches: standalone }),
  };

  if (push) win.PushManager = function PushManager() {};
  if (notification) win.Notification = { permission };

  return win;
}

describe('getInitialPushStatus', () => {
  it('sin clave VAPID no hay notificaciones', () => {
    expect(getInitialPushStatus(browser(), '')).toBe(PUSH_STATUS.UNSUPPORTED);
  });

  it.each([
    ['sin service worker', { worker: false }],
    ['sin PushManager', { push: false }],
    ['sin Notification', { notification: false }],
  ])('navegador %s: no soportado', (_, options) => {
    expect(getInitialPushStatus(browser(options), KEY)).toBe(
      PUSH_STATUS.UNSUPPORTED,
    );
  });

  it.each([
    ['default', PUSH_STATUS.INACTIVE],
    ['denied', PUSH_STATUS.BLOCKED],
    ['granted', PUSH_STATUS.CHECKING],
  ])('permiso %s', (permission, expected) => {
    expect(getInitialPushStatus(browser({ permission }), KEY)).toBe(expected);
  });

  it('iPhone en Safari (sin instalar) pide instalar primero', () => {
    const win = browser({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)',
      push: false,
    });

    expect(getInitialPushStatus(win, KEY)).toBe(PUSH_STATUS.NEEDS_INSTALL);
  });

  it('iPhone con la PWA instalada se evalúa como cualquier navegador', () => {
    const win = browser({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)',
      standalone: true,
    });

    expect(getInitialPushStatus(win, KEY)).toBe(PUSH_STATUS.INACTIVE);
  });
});

describe('isIos / isStandalone', () => {
  it('detecta iPadOS, que se presenta como Mac táctil', () => {
    const win = browser({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      platform: 'MacIntel',
      maxTouchPoints: 5,
    });

    expect(isIos(win)).toBe(true);
  });

  it('un Mac sin pantalla táctil no es iOS', () => {
    const win = browser({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      platform: 'MacIntel',
      maxTouchPoints: 0,
    });

    expect(isIos(win)).toBe(false);
  });

  it('reconoce la PWA abierta desde la pantalla de inicio', () => {
    expect(isStandalone(browser({ standalone: true }))).toBe(true);
    expect(isStandalone({ navigator: { standalone: true } })).toBe(true);
    expect(isStandalone(browser())).toBe(false);
  });
});
