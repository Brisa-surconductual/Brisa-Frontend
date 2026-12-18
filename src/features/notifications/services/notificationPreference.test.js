import { describe, expect, it } from 'vitest';

import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../types/notificationPreferenceText.js';

import {
  canToggle,
  enabledAfterSave,
  needsDisableWarning,
  savedNotice,
  toPreference,
} from './notificationPreference.js';

describe('toPreference', () => {
  it('sin cambios previos las notificaciones están activas', () => {
    expect(toPreference({ activas: true, actualizado_en: null })).toEqual({
      enabled: true,
      updatedAt: null,
    });
  });

  it('respeta una preferencia apagada', () => {
    expect(
      toPreference({ activas: false, actualizado_en: '2026-12-18T15:00:00Z' }),
    ).toEqual({ enabled: false, updatedAt: '2026-12-18T15:00:00Z' });
  });
});

describe('savedNotice', () => {
  it('encender nunca habla de avisos cancelados', () => {
    expect(savedNotice(true, 3)).toBe(TEXT.saved.on);
  });

  it('apagar sin pendientes lo dice sin cifras', () => {
    expect(savedNotice(false, 0)).toBe(TEXT.saved.off);
  });

  it('apagar informa cuántos avisos se cancelaron', () => {
    expect(savedNotice(false, 1)).toBe(TEXT.saved.offCanceled(1));
    expect(savedNotice(false, 4)).toContain('4 avisos pendientes');
  });
});

describe('canToggle', () => {
  it('no responde mientras carga ni durante un guardado (doble clic)', () => {
    expect(canToggle({ enabled: null, isSaving: false })).toBe(false);
    expect(canToggle({ enabled: true, isSaving: true })).toBe(false);
    expect(canToggle({ enabled: false, isSaving: false })).toBe(true);
  });
});

describe('enabledAfterSave', () => {
  it('con éxito muestra lo que confirma el backend', () => {
    expect(
      enabledAfterSave({
        previous: true,
        data: { activas: false },
        failed: false,
      }),
    ).toBe(false);
  });

  it('si falla vuelve al valor previo', () => {
    expect(
      enabledAfterSave({ previous: true, data: undefined, failed: true }),
    ).toBe(true);
    expect(
      enabledAfterSave({ previous: false, data: undefined, failed: true }),
    ).toBe(false);
  });
});

describe('needsDisableWarning', () => {
  it('solo advierte al apagar y solo si la pantalla lo pide', () => {
    expect(
      needsDisableWarning({ nextEnabled: false, warnOnDisable: true }),
    ).toBe(true);
    expect(
      needsDisableWarning({ nextEnabled: false, warnOnDisable: false }),
    ).toBe(false);
    expect(
      needsDisableWarning({ nextEnabled: true, warnOnDisable: true }),
    ).toBe(false);
  });
});
