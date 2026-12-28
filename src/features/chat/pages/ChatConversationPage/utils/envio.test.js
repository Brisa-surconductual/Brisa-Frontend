import { describe, expect, it } from 'vitest';

import { crearCuerpo, nuevoIdRespuesta } from './envio.js';

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const escala = { idNodo: 'n1', entrada: { tipo: 'ESCALA' } };

describe('crearCuerpo (RF-30: D6, D7)', () => {
  it('ESCALA 7 viaja con id, secuencia y hora con desfase (CA-30-1)', () => {
    const cuerpo = crearCuerpo(escala, 7, { secuencia: 4 });

    expect(Object.keys(cuerpo).sort()).toEqual(
      [
        'estado_conectividad',
        'id_interaccion',
        'id_nodo',
        'recursos_no_presentados',
        'secuencia',
        'timestamp_interaccion',
        'tipo_entrada',
        'valor',
      ].sort(),
    );
    expect(cuerpo).toMatchObject({
      id_nodo: 'n1',
      secuencia: 4,
      tipo_entrada: 'ESCALA',
      valor: 7,
      estado_conectividad: 'EN_LINEA',
      recursos_no_presentados: null,
    });
    expect(cuerpo.id_interaccion).toMatch(UUID);
    expect(cuerpo.timestamp_interaccion).toMatch(/[+-]\d{2}:\d{2}$/);
  });

  it('cada confirmación genera un id_interaccion nuevo', () => {
    expect(crearCuerpo(escala, 7, { secuencia: 1 }).id_interaccion).not.toBe(
      crearCuerpo(escala, 7, { secuencia: 1 }).id_interaccion,
    );
  });

  it('lleva los recursos no presentados; una lista vacía viaja como null (CA-30-5)', () => {
    expect(
      crearCuerpo(escala, 7, { secuencia: 1, recursosNoPresentados: ['r1'] })
        .recursos_no_presentados,
    ).toEqual(['r1']);
    expect(
      crearCuerpo(escala, 7, { secuencia: 1, recursosNoPresentados: [] })
        .recursos_no_presentados,
    ).toBeNull();
  });

  it.each([
    ['entrada null', { idNodo: 'n2', entrada: null }],
    ['tipo CONTINUAR', { idNodo: 'n2', entrada: { tipo: 'CONTINUAR' } }],
  ])('%s envía CONTINUAR con valor null (CA-27-6)', (_caso, nodo) => {
    expect(crearCuerpo(nodo, 'x', { secuencia: 1 })).toMatchObject({
      tipo_entrada: 'CONTINUAR',
      valor: null,
    });
  });
});

it('sin randomUUID (contexto sin HTTPS) arma un UUID v4 (D19)', () => {
  const sinRandomUUID = {
    getRandomValues: (b) => globalThis.crypto.getRandomValues(b),
  };
  const id = nuevoIdRespuesta(sinRandomUUID);

  expect(id).toMatch(UUID);
  expect(id).not.toBe(nuevoIdRespuesta(sinRandomUUID));
});
