import { describe, expect, it } from 'vitest';

import { API_ERROR_CLIENTE, toApiError } from '@/shared/utils/apiError.js';

import {
  noStreakCalculation,
  resetByAbsence,
  resetByConsumption,
  streakResponse,
} from '../test-utils/streakFixtures.js';
import { NOTICE_TONE } from '../types/consumptionFrequency.js';
import { STREAK_LOAD_STATUS as L, STREAK_VIEW_KIND as K } from '../types/streak.js';

import {
  classifyStreakError,
  interpretStreak,
  toStreakErrorDisplay,
} from './streak.js';

const view = (data) => {
  const result = interpretStreak(data);
  expect(result.ok).toBe(true);
  return result.view;
};

describe('estados de la racha (RF-59)', () => {
  it('ACTIVA: racha y máximo del backend, sin texto de reinicio', () => {
    expect(view(streakResponse())).toMatchObject({
      kind: K.ACTIVE,
      badge: 'Racha activa',
      showValues: true,
      currentText: '5 días',
      maximumText: '9 días',
      lastResetText: null,
    });
    expect(view(streakResponse()).message).toBe('Llevas 5 días sin vapear. Cada día cuenta.');
  });

  it('singular con un día', () => {
    expect(view(streakResponse({ racha_activa: 1, maximo_historico_racha: 1 })).currentText).toBe('1 día');
  });

  it('EN_PAUSA conserva la racha y lo dice sin culpar', () => {
    const paused = view(streakResponse({ estado_racha: 'EN_PAUSA', racha_activa: 4 }));

    expect(paused).toMatchObject({ kind: K.PAUSED, badge: 'Racha en pausa', currentText: '4 días' });
    expect(paused.message).toMatch(/4 días está en pausa/);
    expect(paused.message).not.toMatch(/culpa|fall|mal|recaída/i);
  });

  it('SIN_RACHA por consumo: reinicio empático con fecha y causa, máximo conservado', () => {
    const reset = view(resetByConsumption());

    expect(reset).toMatchObject({ kind: K.RESET_BY_CONSUMPTION, currentText: '0 días', maximumText: '9 días' });
    expect(reset.message).toMatch(/máximo histórico se conserva/);
    expect(reset.message).not.toMatch(/recaída|fall|culpa/i);
    expect(reset.lastResetText).toMatch(/5 de diciembre, por un reporte de consumo/);
  });

  it('SIN_RACHA por ausencia prolongada: mensaje propio', () => {
    const reset = view(resetByAbsence());

    expect(reset.kind).toBe(K.RESET_BY_ABSENCE);
    expect(reset.message).toMatch(/varios días sin registros/);
    expect(reset.lastResetText).toMatch(/4 de diciembre, por varios días sin registros/);
  });

  it('sin cálculo previo: sin cifras, sin reinicio ni recaída, sin aviso redundante', () => {
    const none = view(noStreakCalculation());

    expect(none).toMatchObject({
      kind: K.NOT_CALCULATED,
      showValues: false,
      lastResetText: null,
      lastCalculationText: null,
      notices: [],
    });
    expect(none.message).toMatch(/Todavía no hay una racha calculada/);
    expect(none.message).not.toMatch(/reinici|recaída/i);
  });

  it('SIN_RACHA calculada sin rupturas: aún no hay racha, con cifras', () => {
    const none = view(noStreakCalculation({ estado_indicador: 'ACTUALIZADO', fecha_ultimo_calculo: '2026-12-06T05:15:40.000Z' }));

    expect(none).toMatchObject({ kind: K.NOT_STARTED, showValues: true, lastResetText: null });
  });

  it('respuesta sin fechas de ruptura: no inventa la fecha del reinicio', () => {
    const reset = view(resetByConsumption({ fecha_ultima_ruptura: null, fecha_ultimo_consumo: null }));

    expect(reset.kind).toBe(K.RESET_BY_CONSUMPTION);
    expect(reset.lastResetText).toBeNull();
  });
});

describe('estado del cálculo', () => {
  it('ACTUALIZADO con fecha: hora de Colombia y sin avisos', () => {
    const ready = view(streakResponse());

    // 05:15 UTC son las 00:15 del 6 de diciembre en Bogotá.
    expect(ready.lastCalculationText).toMatch(/6 de diciembre de 2026/);
    expect(ready.notices).toEqual([]);
  });

  it.each([
    ['CALCULANDO', NOTICE_TONE.INFO, 'Estamos calculando tu racha'],
    ['DESACTUALIZADO', NOTICE_TONE.WARNING, 'Tu racha puede no estar al día'],
    ['ERROR_CALCULO', NOTICE_TONE.DANGER, 'No pudimos actualizar tu racha'],
  ])('%s con cálculo previo', (estado, tone, title) => {
    const [notice] = view(streakResponse({ estado_indicador: estado })).notices;

    expect(notice).toMatchObject({ id: estado, tone, title });
    expect(notice.text).toMatch(/último cálculo registrado/);
  });

  it.each([
    ['CALCULANDO', 'Estamos calculando tu racha'],
    ['ERROR_CALCULO', 'No pudimos calcular tu racha'],
  ])('%s sin cálculo previo no habla de últimos resultados', (estado, title) => {
    const [notice] = view(noStreakCalculation({ estado_indicador: estado })).notices;

    expect(notice.title).toBe(title);
    expect(notice.text).not.toMatch(/último cálculo/);
  });

  it('solo CALCULANDO afirma que hay un cálculo en curso', () => {
    for (const estado of ['ACTUALIZADO', 'DESACTUALIZADO', 'ERROR_CALCULO']) {
      const text = view(streakResponse({ estado_indicador: estado }))
        .notices.map((n) => `${n.title} ${n.text}`)
        .join(' ');
      expect(text).not.toMatch(/calculando|procesamiento pendiente|se actualizará/i);
    }
  });
});

describe('respuestas inválidas: se rechazan completas', () => {
  it.each([
    ['no es objeto', null],
    ['arreglo', []],
    ['racha negativa', streakResponse({ racha_activa: -1 })],
    ['racha decimal', streakResponse({ racha_activa: 1.5 })],
    ['racha como texto', streakResponse({ racha_activa: '5' })],
    ['racha null', streakResponse({ racha_activa: null })],
    ['máximo menor que la racha', streakResponse({ maximo_historico_racha: 3 })],
    ['estado desconocido', streakResponse({ estado_racha: 'ROTA' })],
    ['SIN_RACHA con racha positiva', streakResponse({ estado_racha: 'SIN_RACHA' })],
    ['ACTIVA con racha 0', streakResponse({ racha_activa: 0 })],
    ['fecha inexistente', streakResponse({ fecha_ultima_ruptura: '2026-02-30' })],
    ['causa desconocida', streakResponse({ causa_ultima_ruptura: 'OTRA' })],
    ['indicador desconocido', streakResponse({ estado_indicador: 'LISTO' })],
    ['fecha de cálculo numérica', streakResponse({ fecha_ultimo_calculo: 0 })],
    ['campo ausente', streakResponse({ estado_indicador: undefined })],
  ])('%s', (_, data) => {
    expect(interpretStreak(data)).toEqual({ ok: false });
  });
});

describe('errores', () => {
  const http = (status, codigo, mensaje = 'Del backend.') =>
    toApiError({ response: { status, data: { status, codigo, mensaje } } });

  it('401 lleva al inicio de sesión', () => {
    expect(classifyStreakError(http(401, 'NO_AUTENTICADO')).status).toBe(L.UNAUTHENTICATED);
  });

  it('403 deniega sin mostrar el mensaje del backend ni reintentar', () => {
    const failure = classifyStreakError(http(403, 'ROL_NO_PERMITIDO', 'detalle interno'));

    expect(failure).toMatchObject({ status: L.DENIED, canRetry: false });
    expect(failure.message).not.toContain('detalle interno');
  });

  it('un 500 muestra el mensaje del backend y permite reintentar', () => {
    expect(classifyStreakError(http(500, 'ERROR', 'Falló.'))).toMatchObject({
      status: L.SERVER_ERROR,
      message: 'Falló.',
      canRetry: true,
    });
  });

  it('sin conexión permite reintentar con el texto común', () => {
    const failure = classifyStreakError(toApiError(new Error('Network Error')));

    expect(failure).toMatchObject({ status: L.CONNECTION_ERROR, canRetry: true });
    expect(toStreakErrorDisplay(failure).codigo).toBe(API_ERROR_CLIENTE.SIN_CONEXION);
  });
});
