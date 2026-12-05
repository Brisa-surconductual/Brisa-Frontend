import { describe, expect, it } from 'vitest';

import { TEXTO_DIARIO } from '../types/diario.js';

import {
  ACCION_ERROR,
  normalizeEntradaRequest,
  normalizeEntradaResponse,
  validarEntrada,
  vistaDeError,
} from './entradaDiario.js';

const valida = {
  texto: 'hola',
  codigoEstado: 'ANSIOSO',
  nivel: 3,
  noSeguro: false,
  limite: 100,
};

const palabras = (k) => Array(k).fill('a').join(' ');

describe('validarEntrada', () => {
  it('no marca errores en una entrada válida', () => {
    expect(validarEntrada(valida)).toEqual({});
  });

  it('rechaza texto vacío o sin palabras', () => {
    expect(validarEntrada({ ...valida, texto: '' }).texto).toBe(
      TEXTO_DIARIO.VACIO,
    );
    expect(validarEntrada({ ...valida, texto: ' ☀️ ... ' }).texto).toBe(
      TEXTO_DIARIO.VACIO,
    );
  });

  it('acepta exactamente el límite y rechaza una más', () => {
    expect(
      validarEntrada({ ...valida, texto: palabras(100) }).texto,
    ).toBeUndefined();
    expect(validarEntrada({ ...valida, texto: palabras(101) }).texto).toBe(
      TEXTO_DIARIO.SOBRE_LIMITE,
    );
  });

  it('exige estado y deseo', () => {
    const errores = validarEntrada({
      ...valida,
      codigoEstado: null,
      nivel: null,
    });

    expect(errores.estado).toBe(TEXTO_DIARIO.SIN_ESTADO);
    expect(errores.deseo).toBe(TEXTO_DIARIO.SIN_DESEO);
  });

  it('«No estoy seguro» sustituye al nivel', () => {
    expect(validarEntrada({ ...valida, nivel: null, noSeguro: true })).toEqual(
      {},
    );
  });

  it('rechaza niveles fuera de 1 a 5', () => {
    expect(validarEntrada({ ...valida, nivel: 0 }).deseo).toBeDefined();
    expect(validarEntrada({ ...valida, nivel: 6 }).deseo).toBeDefined();
  });
});

describe('normalizeEntradaRequest', () => {
  it('envía solo los campos del contrato, sin fecha ni id_usuario', () => {
    const body = normalizeEntradaRequest({
      ...valida,
      texto: 'niño hola',
      idSugerencia: undefined,
      fecha_hora_registro: 'x',
      id_usuario: 'y',
    });

    expect(Object.keys(body).sort()).toEqual([
      'codigo_estado',
      'contenido_texto',
      'conteo_cliente_palabras',
      'deseo_no_seguro',
      'id_sugerencia',
      'nivel_deseo_consumo',
    ]);
    expect(body.contenido_texto).toBe('niño hola');
    expect(body.conteo_cliente_palabras).toBe(2);
    expect(body.id_sugerencia).toBeNull();
  });

  it('con «No estoy seguro» omite el nivel', () => {
    const body = normalizeEntradaRequest({
      ...valida,
      noSeguro: true,
      nivel: 4,
    });

    expect(body).not.toHaveProperty('nivel_deseo_consumo');
    expect(body.deseo_no_seguro).toBe(true);
  });

  it('conserva id_sugerencia cuando llega', () => {
    expect(
      normalizeEntradaRequest({ ...valida, idSugerencia: 'u' }).id_sugerencia,
    ).toBe('u');
  });
});

describe('normalizeEntradaResponse', () => {
  it('traduce a camelCase', () => {
    expect(
      normalizeEntradaResponse({ id_entrada: 'a', fecha_hora_registro: 'f' }),
    ).toEqual({ idEntrada: 'a', fechaHoraRegistro: 'f' });
  });
});

describe('vistaDeError', () => {
  const error = (campos) => ({
    status: 400,
    codigo: 'X',
    mensaje: 'm',
    reintentable: false,
    ...campos,
  });

  it('401 pide ir al login', () => {
    const vista = vistaDeError(error({ status: 401, codigo: 'DESCONOCIDO' }));

    expect(vista.accion).toBe(ACCION_ERROR.LOGIN);
  });

  it('403 de consentimiento conserva el mensaje y ofrece el enlace', () => {
    const vista = vistaDeError(
      error({
        status: 403,
        codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
        mensaje: 'Debe aceptar',
      }),
    );

    expect(vista.accion).toBe(ACCION_ERROR.CONSENTIMIENTO);
    expect(vista.error.mensaje).toBe('Debe aceptar');
  });

  it('sin conexión usa el texto RF-46 solo al enviar', () => {
    const sinRespuesta = error({
      status: null,
      codigo: 'SIN_CONEXION',
      mensaje: '',
      reintentable: true,
    });

    expect(vistaDeError(sinRespuesta, { enEnvio: true }).error.mensaje).toBe(
      TEXTO_DIARIO.SIN_CONEXION,
    );
    expect(vistaDeError(sinRespuesta).error.mensaje).toBe('');
  });

  it('el 400 del pipe no muestra su texto técnico', () => {
    const vista = vistaDeError(
      error({ codigo: 'DESCONOCIDO', mensaje: 'property x should not exist' }),
    );

    expect(vista.error.mensaje).toBe('');
  });

  it('el 400 por límite agrega conteo y límite', () => {
    const vista = vistaDeError(
      error({
        codigo: 'DIARIO_TEXTO_FUERA_DE_LIMITE',
        mensaje: 'La entrada supera el máximo de palabras.',
        detalle: { palabras: 101, limite: 100 },
      }),
    );

    expect(vista.error.mensaje).toBe(
      'La entrada supera el máximo de palabras. (101 palabras; límite: 100).',
    );
  });

  it('el vacío del servidor no agrega conteo', () => {
    const vista = vistaDeError(
      error({
        codigo: 'DIARIO_TEXTO_FUERA_DE_LIMITE',
        mensaje: 'vacío',
        detalle: { palabras: 0, limite: 100 },
      }),
    );

    expect(vista.error.mensaje).toBe('vacío');
  });

  it('otros códigos pasan con el mensaje del backend', () => {
    const vista = vistaDeError(
      error({
        status: 409,
        codigo: 'DIARIO_SUGERENCIA_INVALIDA',
        mensaje: 'sug',
      }),
    );

    expect(vista.error.mensaje).toBe('sug');
  });
});
