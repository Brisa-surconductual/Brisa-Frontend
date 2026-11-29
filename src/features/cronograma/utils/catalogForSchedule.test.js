import { describe, expect, it } from 'vitest';

import {
  catalogAvailabilityHint,
  classifyCatalogForSchedule,
  mapCatalogContentForSchedule,
} from './catalogForSchedule.js';

const raw = (extra) => ({
  idContenido: 'c-1',
  nombre: 'Contenido',
  tipoContenido: 'INFORMATIVO',
  asociado: false,
  idAsociasionUnidadTemporalContenido: null,
  listoParaProgramar: true,
  idsCronogramasAsociados: [],
  ...extra,
});
const map = (extra) => mapCatalogContentForSchedule(raw(extra), 'cron-a');

describe('Catálogo por cronograma', () => {
  it.each([
    ['listo y sin cronogramas', {}, 'available'],
    ['listo y solo en otro cronograma', { asociado: true, idsCronogramasAsociados: ['cron-b'] }, 'available'],
    ['incompleto y libre', { listoParaProgramar: false }, 'incomplete'],
    ['listo y ya en este cronograma', { asociado: true, idsCronogramasAsociados: ['cron-b', 'cron-a'] }, 'ninguna'],
    ['incompleto y ya en este cronograma', { listoParaProgramar: false, idsCronogramasAsociados: ['cron-a'] }, 'ninguna'],
  ])('%s → %s', (_caso, extra, expected) => {
    const groups = classifyCatalogForSchedule([map(extra)]);
    const found = Object.entries(groups).find(([, list]) => list.length > 0);

    expect(found?.[0] ?? 'ninguna').toBe(expected);
  });

  it.each([
    ['lista ausente', { idsCronogramasAsociados: undefined }],
    ['lista nula', { idsCronogramasAsociados: null }],
    ['lista con ids no textuales', { idsCronogramasAsociados: [42] }],
    ['listo ausente', { listoParaProgramar: undefined }],
    ['listo como texto', { listoParaProgramar: 'true' }],
  ])('contrato inválido (%s): no se ofrece ni se da por libre', (_caso, extra) => {
    const item = map(extra);
    const { available, incomplete, unverifiable } = classifyCatalogForSchedule([item]);

    expect(item.contractValid).toBe(false);
    expect(item.usedInSchedule).toBeNull();
    expect(available).toEqual([]);
    expect(incomplete).toEqual([]);
    expect(unverifiable).toEqual([item]);
  });

  it('conserva los campos previos del catálogo', () =>
    expect(map({ asociado: true, idAsociasionUnidadTemporalContenido: 'as-1', idsCronogramasAsociados: ['cron-b'] }))
      .toEqual({
        id: 'c-1',
        title: 'Contenido',
        type: 'INFORMATIVO',
        associated: true,
        associationId: 'as-1',
        ready: true,
        contractValid: true,
        usedInSchedule: false,
      }));

  it('excluye lo ya programado en la unidad aunque el catálogo no lo refleje aún', () => {
    const { available } = classifyCatalogForSchedule([map()], new Set(['c-1']));
    expect(available).toEqual([]);
  });

  it('el mensaje apunta a la causa real', () => {
    const hint = (groups) =>
      catalogAvailabilityHint({ catalog: [{}], available: [], incomplete: [], unverifiable: [], ...groups });

    expect(catalogAvailabilityHint({ catalog: [], available: [], incomplete: [], unverifiable: [] }))
      .toMatch(/Aún no hay contenidos/);
    expect(hint({ available: [{}] })).toBe('');
    expect(hint({ incomplete: [{}] })).toMatch(/pendientes de recursos/);
    expect(hint({ unverifiable: [{}] })).toMatch(/No pudimos verificar/);
    expect(hint({})).toMatch(/ya están programados en este cronograma/);
  });
});
