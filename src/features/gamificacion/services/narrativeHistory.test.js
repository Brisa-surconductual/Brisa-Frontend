import { describe, expect, it } from 'vitest';

import {
  describeHistoryError,
  toHistoryEntry,
  toHistoryParams,
  validateDateRange,
} from './narrativeHistory.js';

const ID = '3f6c1a52-8c0e-4a1d-9a55-0d8f9d0a7b11';

describe('toHistoryParams', () => {
  it('sin filtros pide solo la página', () => {
    expect(toHistoryParams({ type: '', from: '', to: '' }, 2)).toEqual({ offset: 40, limit: 20 });
  });

  it('las fechas cubren el día completo en hora de Colombia', () => {
    expect(
      toHistoryParams({ type: 'CAMBIO_ETAPA', from: '2026-12-01', to: '2026-12-02' }, 0),
    ).toEqual({
      tipo_evento: 'CAMBIO_ETAPA',
      desde: '2026-12-01T00:00:00.000-05:00',
      hasta: '2026-12-02T23:59:59.999-05:00',
      offset: 0,
      limit: 20,
    });
  });
});

describe('toHistoryEntry', () => {
  it('muestra el tipo y los cambios en español', () => {
    const entry = toHistoryEntry({
      id_evento: ID,
      tipo_evento: 'CAMBIO_ETAPA',
      id_recurso_narrativo: null,
      estado_anterior: { etapa: 'SEMILLA' },
      estado_nuevo: { etapa: 'PLANTA_JOVEN' },
      marca_temporal: '2026-12-19T15:00:00.000Z',
    });

    expect(entry.title).toBe('Brisa cambió de etapa');
    expect(entry.changes).toEqual([{ label: 'Etapa', before: 'Semilla', after: 'Planta joven' }]);
    expect(entry.when).toMatch(/19.*dic.*2026.*10:00/);
  });

  it('acorta los identificadores y tolera datos desconocidos', () => {
    const entry = toHistoryEntry({
      id_evento: ID,
      tipo_evento: 'OTRO',
      id_recurso_narrativo: ID,
      estado_anterior: null,
      estado_nuevo: { capitulo_activo: ID },
      marca_temporal: 'x',
    });

    expect(entry.title).toBe('OTRO');
    expect(entry.resource).toBe('3f6c1a52');
    expect(entry.changes).toEqual([{ label: 'Capítulo activo', before: null, after: '3f6c1a52' }]);
    expect(entry.when).toBeNull();
  });
});

describe('describeHistoryError', () => {
  it.each([
    [{ status: 401, mensaje: '' }, 'session', false],
    [{ status: 403, mensaje: 'Se requiere permiso.' }, 'denied', false],
    [{ status: 404, mensaje: '' }, 'missing', false],
    [{ status: 503, mensaje: 'Gamificación no disponible.' }, 'failed', true],
    [{ status: null, mensaje: '' }, 'failed', true],
  ])('%o → %s', (error, kind, retryable) => {
    expect(describeHistoryError(error)).toMatchObject({ kind, retryable });
  });

  it('muestra tal cual el mensaje del backend', () => {
    expect(describeHistoryError({ status: 403, mensaje: 'Se requiere permiso.' }).message)
      .toBe('Se requiere permiso.');
  });
});

describe('validateDateRange', () => {
  it.each([
    [{ from: '', to: '' }, ''],
    [{ from: '2026-12-01', to: '2026-12-01' }, ''],
    [{ from: '2026-12-05', to: '2026-12-01' }, 'La fecha final no puede ser anterior a la inicial.'],
  ])('%o', (filters, message) => {
    expect(validateDateRange(filters)).toBe(message);
  });
});
