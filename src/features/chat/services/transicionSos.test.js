import { describe, expect, it } from 'vitest';

import {
  configuracionReglaTransicion,
  payloadCrearTransicion,
  validarTransicion,
  VALORES_TRANSICION_VACIOS,
} from './transicionesAdmin.js';

const INICIAL = {
  id: 'a',
  esNodoInicial: true,
  entrada: { tipo: 'ESCALA', min: 0, max: 10, obligatorio: false },
};
const VALORES = {
  ...VALORES_TRANSICION_VACIOS,
  idNodoOrigen: 'a',
  idNodoDestino: 'b',
  ordenEvaluacion: '1',
};

describe('transición del nodo inicial SOS (RF-43)', () => {
  const config = configuracionReglaTransicion(INICIAL, { esSos: true });

  it('solo pide el destino', () => {
    expect(config.soloPorDefecto).toBe(true);
    expect(validarTransicion(VALORES, config)).toEqual({});
  });

  it('envía una transición SIEMPRE, sin rango ni mensaje', () => {
    expect(payloadCrearTransicion(VALORES, config)).toEqual({
      id_nodo_origen: 'a',
      id_nodo_destino: 'b',
      regla_validacion: { operador_condicion: 'SIEMPRE' },
    });
  });

  it('el árbol grupal sigue pidiendo el rango', () => {
    expect(
      configuracionReglaTransicion(INICIAL, { esSos: false }).operadorFijo,
    ).toBe('RANGO');
  });
});
