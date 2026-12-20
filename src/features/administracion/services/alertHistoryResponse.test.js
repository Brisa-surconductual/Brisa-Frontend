import { describe, expect, it } from 'vitest';

import { ALERT_HISTORY_OUTCOME } from '../types/participantTracking.js';
import { interpretAlertHistoryResponse as interpret } from './alertHistoryResponse.js';

const item = (changes = {}) => ({
  id_alerta: 'a-1',
  tipo_alerta: 'CRAVING_ELEVADO',
  fuente_alerta: 'RF-63',
  fecha_generacion: '2026-03-07T21:15:00-05:00',
  estado_resolucion: 'ACTIVA',
  fecha_resolucion: null,
  ...changes,
});

const response = (changes = {}) => ({
  modo_consulta: 'SOLO_LECTURA',
  total: 1,
  offset: 0,
  limit: 20,
  items: [item()],
  ...changes,
});

describe('Historial de alertas (RF-129): forma del contrato', () => {
  it.each([
    ['página posterior', { offset: 40 }],
    ['primera página', { offset: 0 }],
  ])('200 con items vacíos y total > 0 (%s): fuera de rango, no vacío', (_, changes) => {
    const result = interpret(response({ items: [], total: 3, ...changes }));

    expect(result.outcome).toBe(ALERT_HISTORY_OUTCOME.OUT_OF_RANGE);
    expect(result.alerts).toBeUndefined();
  });

  it.each([
    ['204', null],
    ['sin cuerpo', undefined],
    ['lista vacía con total 0', response({ items: [], total: 0 })],
  ])('%s: sin alertas registradas', (_, value) => {
    const result = interpret(value);

    expect(result.outcome).toBe(ALERT_HISTORY_OUTCOME.EMPTY);
    expect(result.alerts).toEqual([]);
  });

  it.each([
    ['otro modo de consulta', response({ modo_consulta: 'ESCRITURA' })],
    ['sin modo de consulta', response({ modo_consulta: undefined })],
    ['items que no es arreglo', response({ items: { 0: item() } })],
    ['elemento que no es objeto', response({ items: [item(), 'texto'] })],
    ['elemento sin id_alerta', response({ items: [item({ id_alerta: undefined })] })],
    ['elemento sin tipo_alerta', response({ items: [item({ tipo_alerta: ' ' })] })],
    ['elemento sin fecha_generacion', response({ items: [item({ fecha_generacion: null })] })],
    ['elemento sin estado_resolucion', response({ items: [item({ estado_resolucion: '' })] })],
    ['cuerpo que no es objeto', 'texto'],
  ])('%s: mal formada, sin registros', (_, value) => {
    expect(interpret(value)).toEqual({ outcome: ALERT_HISTORY_OUTCOME.MALFORMED });
  });

  it('lista explícita de campos: descarta cualquier dato de más', () => {
    const result = interpret(response({
      items: [item({ notas: 'texto', nivel_craving: 9, email: 'x@example.com' })],
      participante: 'interno',
    }));

    expect(result.outcome).toBe(ALERT_HISTORY_OUTCOME.OK);
    expect(Object.keys(result.alerts[0]).sort()).toEqual(['generatedAt', 'id', 'resolvedAt', 'source', 'status', 'type']);
    expect(JSON.stringify(result)).not.toMatch(/texto|nivel_craving|@|interno/);
  });

  it('conserva los valores, también los desconocidos, y normaliza los vacíos a null', () => {
    const [value] = interpret(response({
      items: [item({ tipo_alerta: 'RECAIDA', fuente_alerta: ' ', estado_resolucion: 'ARCHIVADA', fecha_resolucion: '' })],
    })).alerts;

    expect(value).toEqual({
      id: 'a-1',
      type: 'RECAIDA',
      source: null,
      generatedAt: '2026-03-07T21:15:00-05:00',
      status: 'ARCHIVADA',
      resolvedAt: null,
    });
  });

  it('ordena de la más reciente a la más antigua, con las fechas ilegibles al final', () => {
    const result = interpret(response({
      total: 3,
      items: [
        item({ id_alerta: 'a', fecha_generacion: '2026-02-01T10:00:00Z' }),
        item({ id_alerta: 'b', fecha_generacion: 'sin-fecha' }),
        item({ id_alerta: 'c', fecha_generacion: '2026-03-07T21:15:00-05:00' }),
      ],
    }));

    expect(result.alerts.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('devuelve la página con total, desplazamiento, límite y cantidad', () => {
    const result = interpret(response({ total: 45, offset: 20, limit: 20, items: [item(), item({ id_alerta: 'a-2' })] }));

    expect(result.page).toEqual({ total: 45, offset: 20, limit: 20, count: 2 });
  });

  it('con total o límite inválidos usa la cantidad recibida y el tamaño de página', () => {
    const result = interpret(response({ total: 'x', offset: -1, limit: 0 }));

    expect(result.page).toEqual({ total: 1, offset: 0, limit: 20, count: 1 });
  });

  it('el resultado es inmutable', () => {
    const result = interpret(response());

    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.alerts)).toBe(true);
    expect(Object.isFrozen(result.alerts[0])).toBe(true);
    expect(Object.isFrozen(result.page)).toBe(true);
  });
});
