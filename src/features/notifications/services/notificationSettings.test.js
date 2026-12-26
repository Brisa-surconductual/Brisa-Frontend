import { describe, expect, it } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  describeSettings,
  isChangedByOther,
  nextTab,
  savedNotice,
  settingKey,
  settingsAfterFailedLoad,
  validateSetting,
} from './notificationSettings.js';

const windows = [
  ['MANANA', '07:00', '11:59'],
  ['TARDE', '12:00', '17:59'],
  ['NOCHE', '18:00', '21:59'],
].map(([segmento, hora_inicio, hora_fin]) => ({
  segmento,
  hora_inicio,
  hora_fin,
  habilitada_dias_habiles: true,
  habilitada_fines_semana: true,
}));

const change = (index, changes) =>
  windows.map((window, i) =>
    i === index ? { ...window, ...changes } : window,
  );

describe('Reglas de la pantalla de horarios y límites', () => {
  it('limita las notificaciones al día a 2 y 3', () => {
    const limit = (dias_habiles, fines_semana) =>
      validateSetting('LIMITE_DIARIO', { dias_habiles, fines_semana });

    expect(limit(2, 3)).toBe('');
    expect(limit(1, 1)).toBe('');
    expect(limit(3, 3)).toContain('entre 1 y 2');
    expect(limit(2, 4)).toContain('entre 1 y 3');
    expect(limit('', 3)).not.toBe('');
  });

  it('pide un intervalo de 3 a 12 horas enteras', () => {
    const interval = (horas) => validateSetting('INTERVALO_MINIMO', { horas });

    expect(interval(3)).toBe('');
    expect(interval(12)).toBe('');
    for (const horas of [2, 13, 3.5, '']) {
      expect(interval(horas)).toContain('entre 3 y 12');
    }
  });

  it('revisa orden, cruces y que quede alguna franja encendida', () => {
    const check = (value) => validateSetting('FRANJAS_HORARIAS', value);
    const off = windows.map((w) => ({ ...w, habilitada_fines_semana: false }));

    expect(check(windows)).toBe('');
    expect(check(change(0, { hora_inicio: '' }))).toContain('Mañana');
    expect(check(change(2, { hora_inicio: '22:00' }))).toContain('Noche');
    expect(check(change(0, { hora_fin: '12:00' }))).toContain('cruzar');
    expect(check(off)).toContain('fin de semana');
  });

  it('resume en palabras el efecto de los tres ajustes', () => {
    const summary = describeSettings({
      LIMITE_DIARIO: { dias_habiles: 1, fines_semana: 3 },
      INTERVALO_MINIMO: { horas: 4 },
      FRANJAS_HORARIAS: change(2, { habilitada_dias_habiles: false }),
    });

    expect(summary.weekdays).toBe(
      'Entre semana: hasta 1 al día, con 4 horas entre una y otra, en 07:00–11:59 y 12:00–17:59.',
    );
    expect(summary.weekends).toBe(
      'Fin de semana: hasta 3 al día, con 4 horas entre una y otra, en 07:00–11:59, 12:00–17:59 y 18:00–21:59.',
    );
  });

  it('la clave de un bloque solo cambia si cambia su valor', () => {
    const value = { dias_habiles: 2, fines_semana: 3 };
    const reordered = { fines_semana: 3, dias_habiles: 2 };

    expect(settingKey('LIMITE_DIARIO', reordered)).toBe(
      settingKey('LIMITE_DIARIO', value),
    );
    expect(settingKey('LIMITE_DIARIO', { ...value, dias_habiles: 1 })).not.toBe(
      settingKey('LIMITE_DIARIO', value),
    );
  });

  it('si falla una recarga se conserva lo que ya se mostraba', () => {
    const settings = { INTERVALO_MINIMO: { horas: 3 } };
    const error = { codigo: 'X' };

    expect(settingsAfterFailedLoad({ settings }, error)).toEqual({
      settings,
      isLoading: false,
      loadError: error,
    });
    expect(settingsAfterFailedLoad({ settings: null }, error).settings).toBe(
      null,
    );
  });

  it.each([
    [409, 'CONFIGURACION_MODIFICADA', true],
    [409, 'OTRO_CONFLICTO', false],
    [400, 'CONFIGURACION_SOLO_GLOBAL', false],
    [500, undefined, false],
  ])(
    'un %i con codigo %s: ¿lo cambió otra persona? %s',
    (status, codigo, expected) => {
      const error = toApiError({ response: { status, data: { codigo } } });

      expect(isChangedByOther(error)).toBe(expected);
    },
  );

  it('sin conexión no se toma por un cambio de otra persona', () => {
    expect(isChangedByOther(toApiError(new Error('red')))).toBe(false);
  });

  it('solo dice que se guardó cuando hubo un cambio', () => {
    expect(savedNotice(true)).toBe('Cambios guardados.');
    expect(savedNotice(false)).toBe('No había cambios que guardar.');
  });

  it('Inicio y Fin van a la primera y a la última pestaña', () => {
    const ids = ['a', 'b', 'c'];

    expect(nextTab(ids, 'b', 'Home')).toBe('a');
    expect(nextTab(ids, 'b', 'End')).toBe('c');
  });

  it('las flechas recorren las pestañas en círculo', () => {
    const ids = ['a', 'b', 'c'];

    expect(nextTab(ids, 'a', 'ArrowRight')).toBe('b');
    expect(nextTab(ids, 'a', 'ArrowLeft')).toBe('c');
    expect(nextTab(ids, 'c', 'ArrowRight')).toBe('a');
    expect(nextTab(ids, 'b', 'Enter')).toBeNull();
  });
});
