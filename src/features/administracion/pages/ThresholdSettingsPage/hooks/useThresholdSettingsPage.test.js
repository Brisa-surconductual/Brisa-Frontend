import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_SAVE_RESULT as R,
} from '../../../types/thresholdSettings.js';
import { SEED_VALUES, thresholdsResponse } from '../../../utils/thresholdSettingsTestData.js';

import { useThresholdSettingsPage } from './useThresholdSettingsPage.js';

/*
 * React mínimo para entorno node que conserva el estado entre renders:
 * cada useState es una celda por orden de llamada; los efectos se guardan
 * con sus dependencias para ejecutarlos a mano. Ninguna petición real:
 * la fuente es un doble con la misma firma. Datos sintéticos.
 */
const react = vi.hoisted(() => ({ cells: [], refs: [], effects: [], index: 0, refIndex: 0 }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const i = react.index++;
    if (!(i in react.cells)) react.cells[i] = typeof initial === 'function' ? initial() : initial;
    return [
      react.cells[i],
      (update) => {
        react.cells[i] = typeof update === 'function' ? update(react.cells[i]) : update;
      },
    ];
  },
  useEffect(effect, deps) {
    react.effects.push({ effect, deps });
  },
  useRef(initial) {
    const i = react.refIndex++;
    if (!(i in react.refs)) react.refs[i] = { current: initial };
    return react.refs[i];
  },
}));

const LOAD_EFFECT = 1;
const httpError = (status, data = {}) => toApiError({ response: { status, data } });
const offline = () => toApiError(new Error('Network Error'));

let source;
let result;

function render(args = { source }, hook = useThresholdSettingsPage) {
  react.index = 0;
  react.refIndex = 0;
  react.effects = [];
  result = hook(args);
  return result;
}

const loadEffect = () => react.effects[LOAD_EFFECT];

// Monta el efecto de carga, deja correr el temporizador y re-renderiza.
async function runLoad() {
  const cleanup = loadEffect().effect();
  await vi.runAllTimersAsync();
  render();
  return cleanup;
}

const item = (type) => result.items.find((candidate) => candidate.type === type);

async function edit(type, field, text) {
  result.changeDraft(type, field, text);
  render();
}

async function save(type) {
  const pending = result.save(type);
  render();
  await pending;
  render();
}

function applied(type, previous, current) {
  return Promise.resolve({
    tipo_umbral: type,
    valor_anterior: previous,
    valor_vigente: current,
    unidad_medida: 'puntaje',
    cambio_aplicado: true,
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  react.cells = [];
  react.refs = [];
  source = {
    listThresholds: vi.fn(() => Promise.resolve(thresholdsResponse())),
    updateThreshold: vi.fn((type, body) => applied(type, body.valor_anterior_esperado, body.valor_nuevo)),
  };
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Carga de los parámetros (GET)', () => {
  it('empieza cargando y, tras el GET, muestra los 13 parámetros', async () => {
    render();
    expect(result).toMatchObject({ status: L.LOADING, isLoading: true, hasEntries: false });

    await runLoad();

    expect(source.listThresholds).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(L.READY);
    expect(result.items).toHaveLength(13);
    expect(item('INACTIVIDAD')).toMatchObject({ original: 7, draft: '7', unit: 'dias', dirty: false });
  });

  it('StrictMode: el primer montaje desmontado no lanza la consulta', async () => {
    render();
    const cleanup = loadEffect().effect();
    cleanup();
    await runLoad();

    expect(source.listThresholds).toHaveBeenCalledTimes(1);
  });

  it('una respuesta que llega tras desmontar se ignora', async () => {
    let resolve;
    source.listThresholds = vi.fn(() => new Promise((done) => { resolve = done; }));
    render();
    const cleanup = loadEffect().effect();
    await vi.runAllTimersAsync();
    cleanup();
    resolve(thresholdsResponse());
    await vi.runAllTimersAsync();
    render();

    expect(result.status).toBe(L.LOADING);
    expect(result.hasEntries).toBe(false);
  });

  it.each([
    ['503', httpError(503, { codigo: 'M05_NO_DISPONIBLE', mensaje: 'El módulo de seguimiento no se encuentra disponible en este momento.' }), L.UNAVAILABLE],
    ['403', httpError(403, { mensaje: 'No tiene permisos.' }), L.DENIED],
    ['500', httpError(500), L.SERVER_ERROR],
    ['red', offline(), L.CONNECTION_ERROR],
  ])('error %s en el GET: estado propio, sin valores', async (_, error, status) => {
    source.listThresholds = vi.fn(() => Promise.reject(error));
    render();
    await runLoad();

    expect(result.status).toBe(status);
    expect(result.items).toEqual([]);
    expect(result.error.message).toBe(error.mensaje);
  });

  it('una respuesta incompleta o duplicada se rechaza completa', async () => {
    const data = thresholdsResponse();
    data.items[1] = data.items[0];
    source.listThresholds = vi.fn(() => Promise.resolve(data));
    render();
    await runLoad();

    expect(result.status).toBe(L.INVALID_RESPONSE);
    expect(result.items).toEqual([]);
  });

  it('recargar es manual; si falla, conserva los valores ya mostrados', async () => {
    render();
    await runLoad();
    source.listThresholds = vi.fn(() => Promise.reject(httpError(500)));

    result.reload();
    render();
    expect(result.status).toBe(L.LOADING);
    await runLoad();

    expect(source.listThresholds).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(L.SERVER_ERROR);
    expect(result.items).toHaveLength(13);
    // Sin reintentos automáticos.
    await vi.runAllTimersAsync();
    expect(source.listThresholds).toHaveBeenCalledTimes(1);
  });

  it('401 en el GET lleva al inicio de sesión', async () => {
    source.listThresholds = vi.fn(() => Promise.reject(httpError(401)));
    render();
    await runLoad();

    expect(result.status).toBe(L.UNAUTHENTICATED);
  });
});

describe('Edición sin escrituras involuntarias', () => {
  beforeEach(async () => {
    render();
    await runLoad();
  });

  it('escribir solo cambia el borrador: ninguna petición', async () => {
    await edit('CRAVING_ELEVADO', 'value', '4');
    await edit('PESOS_PROGRESO', 'consumo', '0.5');
    await vi.runAllTimersAsync();

    expect(item('CRAVING_ELEVADO')).toMatchObject({ draft: '4', original: 3, dirty: true });
    expect(source.updateThreshold).not.toHaveBeenCalled();
    expect(source.listThresholds).toHaveBeenCalledTimes(1);
  });

  it('descartar vuelve al valor vigente sin peticiones', async () => {
    await edit('CRAVING_ELEVADO', 'value', '4');
    result.changeJustification('CRAVING_ELEVADO', 'Motivo');
    result.reset('CRAVING_ELEVADO');
    render();

    expect(item('CRAVING_ELEVADO')).toMatchObject({ draft: '3', justification: '', dirty: false });
    expect(source.updateThreshold).not.toHaveBeenCalled();
  });

  it('un valor inválido no se envía y muestra el error del campo', async () => {
    await edit('INACTIVIDAD', 'value', '61');
    await save('INACTIVIDAD');

    expect(source.updateThreshold).not.toHaveBeenCalled();
    expect(item('INACTIVIDAD').errors).toEqual({ value: 'Debe estar entre 1 y 60.' });
  });

  it('sin cambios no hay nada que guardar', async () => {
    await save('INACTIVIDAD');
    expect(source.updateThreshold).not.toHaveBeenCalled();
  });
});

describe('Guardado (PATCH) y control de concurrencia', () => {
  beforeEach(async () => {
    render();
    await runLoad();
  });

  it('envía el valor editado y, como esperado, el valor original del GET (no el del formulario)', async () => {
    await edit('CRAVING_ELEVADO', 'value', '2');
    await edit('CRAVING_ELEVADO', 'value', '3.5');
    await edit('CRAVING_ELEVADO', 'value', '4');
    result.changeJustification('CRAVING_ELEVADO', '  Acordado con psicología  ');
    render();
    await save('CRAVING_ELEVADO');

    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
    expect(source.updateThreshold).toHaveBeenCalledWith('CRAVING_ELEVADO', {
      valor_nuevo: 4,
      valor_anterior_esperado: 3,
      justificacion_cambio: 'Acordado con psicología',
    });
  });

  it('objetos: envía la estructura exacta y el original recibido', async () => {
    await edit('PESOS_PROGRESO', 'consumo', '0.5');
    await edit('PESOS_PROGRESO', 'emocional', '0.1');
    await save('PESOS_PROGRESO');

    const [, body] = source.updateThreshold.mock.calls[0];
    expect(body).toEqual({
      valor_nuevo: { consumo: 0.5, adherencia: 0.4, emocional: 0.1 },
      valor_anterior_esperado: SEED_VALUES.PESOS_PROGRESO,
    });
    expect(body).not.toHaveProperty('justificacion_cambio');
  });

  it('cambio aplicado: confirma, actualiza la referencia y recarga una sola vez', async () => {
    await edit('CRAVING_ELEVADO', 'value', '4');
    await save('CRAVING_ELEVADO');

    expect(item('CRAVING_ELEVADO')).toMatchObject({ original: 4, draft: '4', feedback: { result: R.APPLIED } });
    expect(result.status).toBe(L.LOADING);

    source.listThresholds = vi.fn(() =>
      Promise.resolve({
        items: thresholdsResponse({ CRAVING_ELEVADO: 4 }).items.map((entry) =>
          entry.tipo_umbral === 'CRAVING_ELEVADO' ? { ...entry, fecha_actualizacion: '2026-12-12T15:00:00Z' } : entry,
        ),
      }),
    );
    await runLoad();

    expect(source.listThresholds).toHaveBeenCalledTimes(1);
    expect(item('CRAVING_ELEVADO')).toMatchObject({
      original: 4,
      updatedAt: '2026-12-12T15:00:00Z',
      feedback: { result: R.APPLIED },
    });
    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
  });

  it('cambio_aplicado false: «ya estaba vigente», sin recargar ni afirmar un cambio', async () => {
    source.updateThreshold = vi.fn(() => Promise.resolve({
      tipo_umbral: 'CRAVING_ELEVADO', valor_anterior: 3, valor_vigente: 3, unidad_medida: 'puntaje', cambio_aplicado: false,
    }));
    await edit('CRAVING_ELEVADO', 'value', '3.0');
    await save('CRAVING_ELEVADO');

    expect(source.updateThreshold.mock.calls[0][1]).toMatchObject({ valor_nuevo: 3, valor_anterior_esperado: 3 });
    expect(item('CRAVING_ELEVADO').feedback.result).toBe(R.UNCHANGED);
    expect(result.status).toBe(L.READY);
  });

  it('doble clic: una sola petición', async () => {
    let finish;
    source.updateThreshold = vi.fn(() => new Promise((done) => { finish = done; }));
    await edit('CRAVING_ELEVADO', 'value', '4');

    const first = result.save('CRAVING_ELEVADO');
    const second = result.save('CRAVING_ELEVADO');
    render();
    expect(result.savingType).toBe('CRAVING_ELEVADO');
    expect(result.isBusy).toBe(true);
    // Mientras tanto, otro parámetro tampoco se guarda.
    await edit('INACTIVIDAD', 'value', '8');
    await result.save('INACTIVIDAD');

    finish({ tipo_umbral: 'CRAVING_ELEVADO', valor_anterior: 3, valor_vigente: 4, unidad_medida: 'puntaje', cambio_aplicado: true });
    await Promise.all([first, second]);

    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
  });

  it('409 entre dos lecturas: conserva el mensaje, bloquea el guardado y solo «Recargar» trae el valor vigente', async () => {
    const message = 'El valor del parámetro cambió; recargue y vuelva a intentarlo.';
    // Otra sesión cambió INACTIVIDAD de 7 a 10 después de nuestra lectura.
    source.updateThreshold = vi.fn(() =>
      Promise.reject(httpError(409, { status: 409, codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL', message })));
    await edit('INACTIVIDAD', 'value', '8');
    await save('INACTIVIDAD');

    expect(source.updateThreshold.mock.calls[0][1]).toEqual({ valor_nuevo: 8, valor_anterior_esperado: 7 });
    expect(item('INACTIVIDAD')).toMatchObject({
      blocked: true,
      draft: '8',
      original: 7,
      feedback: { result: R.CONFLICT, message, needsReload: true },
    });

    // Sin reintento automático y sin poder guardar hasta recargar.
    await vi.runAllTimersAsync();
    await save('INACTIVIDAD');
    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
    expect(source.listThresholds).toHaveBeenCalledTimes(1);

    source.listThresholds = vi.fn(() => Promise.resolve(thresholdsResponse({ INACTIVIDAD: 10 })));
    result.reload();
    render();
    await runLoad();

    expect(item('INACTIVIDAD')).toMatchObject({
      original: 10,
      draft: '10',
      blocked: false,
      feedback: { result: R.RELOADED },
    });

    // El siguiente guardado ya espera el valor vigente.
    source.updateThreshold = vi.fn((type, body) => applied(type, body.valor_anterior_esperado, body.valor_nuevo));
    await edit('INACTIVIDAD', 'value', '12');
    await save('INACTIVIDAD');
    expect(source.updateThreshold.mock.calls[0][1]).toEqual({ valor_nuevo: 12, valor_anterior_esperado: 10 });
  });

  it('una recarga conserva los borradores sin guardar y su valor de referencia', async () => {
    await edit('UMBRAL_TENDENCIA', 'value', '20');
    source.listThresholds = vi.fn(() => Promise.resolve(thresholdsResponse({ UMBRAL_TENDENCIA: 15 })));
    result.reload();
    render();
    await runLoad();

    expect(item('UMBRAL_TENDENCIA')).toMatchObject({ draft: '20', original: 10 });
    await save('UMBRAL_TENDENCIA');
    expect(source.updateThreshold.mock.calls[0][1]).toEqual({ valor_nuevo: 20, valor_anterior_esperado: 10 });
  });

  it.each([
    ['400', httpError(400, { codigo: 'VALOR_UMBRAL_INVALIDO', message: 'El valor ingresado no es válido para este umbral. Verifique el rango permitido.' }), R.INVALID_VALUE, false],
    ['403', httpError(403, { codigo: 'CSRF_TOKEN_INVALIDO', mensaje: 'El token CSRF no es válido.' }), R.DENIED, false],
    ['404', httpError(404, { codigo: 'TIPO_UMBRAL_NO_EXISTE', message: 'El tipo de umbral seleccionado no existe.' }), R.NOT_FOUND, true],
    ['500', httpError(500, { codigo: 'ERROR_GUARDAR_UMBRAL', message: 'No fue posible guardar la configuración del umbral en este momento. Intente nuevamente más tarde.' }), R.SERVER_ERROR, true],
    ['503', httpError(503, { codigo: 'M05_NO_DISPONIBLE', mensaje: 'El módulo de seguimiento no se encuentra disponible en este momento.' }), R.SERVER_ERROR, true],
  ])('%s: mensaje exacto del backend, sin borrar valores vigentes ni reintentar', async (_, error, outcome, blocked) => {
    source.updateThreshold = vi.fn(() => Promise.reject(error));
    await edit('CRAVING_ELEVADO', 'value', '4');
    await save('CRAVING_ELEVADO');
    await vi.runAllTimersAsync();

    expect(item('CRAVING_ELEVADO')).toMatchObject({
      original: 3,
      draft: '4',
      blocked,
      feedback: { result: outcome, message: error.mensaje },
    });
    expect(result.items).toHaveLength(13);
    expect(result.status).toBe(L.READY);
    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
  });

  it('error de red en el PATCH: no supone nada y exige recargar antes de guardar', async () => {
    source.updateThreshold = vi.fn(() => Promise.reject(offline()));
    await edit('CRAVING_ELEVADO', 'value', '4');
    await save('CRAVING_ELEVADO');
    await save('CRAVING_ELEVADO');

    expect(item('CRAVING_ELEVADO')).toMatchObject({
      original: 3,
      blocked: true,
      feedback: { result: R.CONNECTION_ERROR, needsReload: true },
    });
    expect(source.updateThreshold).toHaveBeenCalledTimes(1);
  });

  it('una respuesta 200 ilegible no se toma como éxito', async () => {
    source.updateThreshold = vi.fn(() => Promise.resolve({ ok: true }));
    await edit('CRAVING_ELEVADO', 'value', '4');
    await save('CRAVING_ELEVADO');

    expect(item('CRAVING_ELEVADO')).toMatchObject({
      original: 3,
      blocked: true,
      feedback: { result: R.INVALID_RESPONSE },
    });
    expect(result.status).toBe(L.READY);
  });

  it('401 en el PATCH: sale de la pantalla sin dejar valores', async () => {
    source.updateThreshold = vi.fn(() => Promise.reject(httpError(401)));
    await edit('CRAVING_ELEVADO', 'value', '4');
    await save('CRAVING_ELEVADO');

    expect(result.status).toBe(L.UNAUTHENTICATED);
    expect(result.items).toEqual([]);
  });

  it('no se guarda mientras se recargan los valores', async () => {
    await edit('CRAVING_ELEVADO', 'value', '4');
    result.reload();
    render();
    await save('CRAVING_ELEVADO');

    expect(source.updateThreshold).not.toHaveBeenCalled();
  });
});
