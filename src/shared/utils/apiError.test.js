import { describe, expect, it } from 'vitest';
import axios, { AxiosHeaders } from 'axios';

import { toApiError, toApiErrorBlob } from './apiError.js';

const conRespuesta = (status, data) => ({ response: { status, data } });

describe('toApiError', () => {
  it('sin respuesta del servidor es SIN_CONEXION y reintentable', () => {
    expect(toApiError(new Error('Network Error'))).toEqual({
      status: null,
      codigo: 'SIN_CONEXION',
      mensaje: '',
      campo: null,
      reintentable: true,
    });
  });

  it('un 400 conserva codigo, mensaje y campo y no es reintentable', () => {
    const data = { codigo: 'FUERA_DE_RANGO', mensaje: 'X', campo: 'valor' };

    expect(toApiError(conRespuesta(400, data))).toEqual({
      status: 400,
      ...data,
      reintentable: false,
    });
  });

  it('un 503 sin cuerpo es DESCONOCIDO y reintentable', () => {
    expect(toApiError(conRespuesta(503))).toMatchObject({
      codigo: 'DESCONOCIDO',
      mensaje: '',
      reintentable: true,
    });
  });

  it('une el message en arreglo de la validación de Nest', () => {
    const error = toApiError(conRespuesta(400, { message: ['a', 'b'] }));

    expect(error.mensaje).toBe('a b');
  });

  it('devuelve igual un error ya normalizado', () => {
    const primero = toApiError(conRespuesta(500, { mensaje: 'Falla' }));

    expect(toApiError(primero)).toBe(primero);
  });

  it('RF-37: conserva el X-Request-Id que devolvió el servidor', () => {
    const error = toApiError({
      response: {
        status: 500,
        headers: { 'x-request-id': 'req-500' },
        data: { codigo: 'ERROR_PERSISTENCIA', mensaje: 'No se pudo guardar.' },
      },
    });

    expect(error).toMatchObject({ status: 500, requestId: 'req-500' });
  });

  it('RF-37: sin respuesta conserva el X-Request-Id enviado', () => {
    const error = toApiError({
      config: { headers: { 'X-Request-Id': 'req-enviado' } },
    });

    expect(error).toMatchObject({
      codigo: 'SIN_CONEXION',
      requestId: 'req-enviado',
    });
  });

  it('RF-37: un 500 solo expone el mensaje seguro, nunca trazas ni SQL', () => {
    const error = toApiError(
      conRespuesta(500, {
        codigo: 'ERROR_PERSISTENCIA',
        mensaje: 'No se pudo guardar tu respuesta. Inténtalo de nuevo.',
        stack: 'Error at /app/src/x.ts:10',
        sql: 'SELECT * FROM chat.sesiones',
      }),
    );

    expect(Object.keys(error).sort()).toEqual(
      ['campo', 'codigo', 'mensaje', 'reintentable', 'status'].sort(),
    );
    expect(JSON.stringify(error)).not.toMatch(/stack|SELECT|\/app\//);
  });
});

describe('datos extra del cuerpo y Retry-After', () => {
  const BASE = {
    status: 422,
    codigo: 'X',
    mensaje: 'Y',
    campo: null,
    reintentable: false,
  };
  const cuerpo = { codigo: 'X', mensaje: 'Y' };

  it.each([
    ['detalles', { codigo_participante: 'P-1' }],
    ['detalles', ['a', 'b']],
    ['detalle', { palabras: 510, limite: 500 }],
    ['terminos_detectados', ['uno', 'dos']],
    ['captcha_requerido', true],
    ['captcha_requerido', false],
    ['reintentar_en_segundos', 30],
    ['reintentar_en_segundos', 0],
  ])('conserva %s con el valor %j', (clave, valor) => {
    const error = toApiError(conRespuesta(422, { ...cuerpo, [clave]: valor }));

    expect(error).toStrictEqual({ ...BASE, [clave]: valor });
  });

  it('expone Retry-After como texto, con las cabeceras reales de axios', () => {
    const headers = AxiosHeaders.from('Retry-After: 120\r\n');
    const error = toApiError({
      response: { status: 422, headers, data: cuerpo },
    });

    expect(error).toStrictEqual({ ...BASE, retryAfter: '120' });
  });

  it('un dato ausente o null no agrega la clave', () => {
    const nulos = {
      detalles: null,
      detalle: null,
      terminos_detectados: null,
      captcha_requerido: null,
      reintentar_en_segundos: null,
    };
    const conNulos = toApiError({
      response: {
        status: 422,
        headers: new AxiosHeaders(),
        data: { ...cuerpo, ...nulos },
      },
    });

    expect(conNulos).toStrictEqual(BASE);
    expect(toApiError(conRespuesta(422, cuerpo))).toStrictEqual(BASE);
  });

  it('toApiErrorBlob conserva los mismos datos', async () => {
    const extra = {
      detalles: { total: 2 },
      detalle: { limite: 500 },
      terminos_detectados: ['uno'],
      captcha_requerido: false,
      reintentar_en_segundos: 0,
    };
    const error = await toApiErrorBlob({
      response: {
        status: 422,
        headers: AxiosHeaders.from('Retry-After: 120\r\n'),
        data: new Blob([JSON.stringify({ ...cuerpo, ...extra })]),
      },
    });

    expect(error).toStrictEqual({ ...BASE, ...extra, retryAfter: '120' });
  });

  it('no copia ningún otro dato del cuerpo', () => {
    const error = toApiError(
      conRespuesta(422, {
        ...cuerpo,
        detalle: 'd',
        stack: 'Error at /app/src/x.ts:10',
        sql: 'SELECT 1',
        otro: 1,
      }),
    );

    expect(error).toStrictEqual({ ...BASE, detalle: 'd' });
  });
});

describe('toApiError ante una cancelación (R6)', () => {
  it('devuelve el CanceledError de un AbortController real, no SIN_CONEXION', async () => {
    const controller = new AbortController();
    controller.abort();
    const cliente = axios.create({
      adapter: () => Promise.reject(new Error('no debía llegar al adaptador')),
    });

    const error = await cliente
      .get('/x', { signal: controller.signal })
      .catch((e) => e);
    const resultado = toApiError(error);

    expect(resultado).toBe(error);
    expect(axios.isCancel(resultado)).toBe(true);
    expect(resultado.codigo).toBeUndefined();
  });
});

describe('toApiErrorBlob (R7)', () => {
  const conBlob = (status, contenido, tipo = 'application/json') => ({
    response: {
      status,
      headers: { 'x-request-id': 'req-blob' },
      data: new Blob([contenido], { type: tipo }),
    },
  });

  it('lee el JSON del Blob y conserva codigo, mensaje y requestId', async () => {
    const cuerpo = JSON.stringify({
      codigo: 'COHORTE_NO_ACTIVA',
      mensaje: 'La cohorte no está activa.',
    });

    expect(await toApiErrorBlob(conBlob(422, cuerpo))).toEqual({
      status: 422,
      codigo: 'COHORTE_NO_ACTIVA',
      mensaje: 'La cohorte no está activa.',
      campo: null,
      reintentable: false,
      requestId: 'req-blob',
    });
  });

  it('un Blob que no es JSON queda DESCONOCIDO con su status', async () => {
    const error = await toApiErrorBlob(conBlob(502, '<html>', 'text/html'));

    expect(error).toMatchObject({ status: 502, codigo: 'DESCONOCIDO' });
  });

  it('un Blob vacío queda DESCONOCIDO con su status', async () => {
    const error = await toApiErrorBlob(conBlob(500, ''));

    expect(error).toMatchObject({ status: 500, codigo: 'DESCONOCIDO' });
  });

  it('sin Blob se comporta como toApiError', async () => {
    expect(await toApiErrorBlob(new Error('Network Error'))).toMatchObject({
      codigo: 'SIN_CONEXION',
    });
  });
});
