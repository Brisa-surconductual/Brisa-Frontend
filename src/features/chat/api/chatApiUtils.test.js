import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { crearNodo } from './arbol/crearNodo.js';
import { conIdPeticion } from './chatApiUtils.js';
import { iniciarSesionConversacional } from './sesion/iniciarSesionConversacional.js';

const adaptadorOriginal = apiClient.defaults.adapter;

// El `apiClient` real con la respuesta HTTP simulada (`null`: sin respuesta).
function responder(respuesta) {
  apiClient.defaults.adapter = async (config) => {
    throw new AxiosError(
      'falla',
      respuesta ? AxiosError.ERR_BAD_REQUEST : AxiosError.ERR_NETWORK,
      config,
      null,
      respuesta && { headers: {}, config, ...respuesta },
    );
  };
}

beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null }));
afterEach(() => {
  apiClient.defaults.adapter = adaptadorOriginal;
  vi.unstubAllGlobals();
});

describe('chatApiUtils (RF-37)', () => {
  it('un error HTTP conserva el id que devolvió el servidor', async () => {
    responder({
      status: 409,
      headers: { 'x-request-id': 'req-409' },
      data: { codigo: 'ESTADO_INCONSISTENTE', mensaje: 'Inconsistente.' },
    });

    await expect(iniciarSesionConversacional()).rejects.toMatchObject({
      codigo: 'ESTADO_INCONSISTENTE',
      status: 409,
      mensaje: 'Inconsistente.',
      requestId: 'req-409',
    });
  });

  it('sin respuesta es SIN_CONEXION y conserva el id enviado', async () => {
    responder(null);

    await expect(iniciarSesionConversacional()).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
      status: null,
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/i),
    });
  });

  it('conIdPeticion agrega un X-Request-Id distinto sin perder la configuración', () => {
    const a = conIdPeticion({ params: { limite: 5 } });
    const b = conIdPeticion();

    expect(a.params).toEqual({ limite: 5 });
    expect(a.headers['X-Request-Id']).toMatch(/^[0-9a-f-]{36}$/i);
    expect(b.headers['X-Request-Id']).not.toBe(a.headers['X-Request-Id']);
  });
});

describe('chatApiUtils · detalles del error (RF-25)', () => {
  it('conserva `detalles` (orden_esperado de ORDEN_NODO_CON_SALTO)', async () => {
    responder({
      status: 400,
      data: {
        codigo: 'ORDEN_NODO_CON_SALTO',
        message: 'El siguiente orden disponible es 5.',
        detalles: { orden_esperado: 5, orden_recibido: 9 },
      },
    });

    await expect(crearNodo('f-1', {})).rejects.toMatchObject({
      codigo: 'ORDEN_NODO_CON_SALTO',
      mensaje: 'El siguiente orden disponible es 5.',
      detalles: { orden_esperado: 5, orden_recibido: 9 },
    });
  });

  it('sin `detalles` en la respuesta no se agrega (sin datos inventados)', async () => {
    responder({ status: 409, data: { codigo: 'X' } });

    const error = await crearNodo('f-1', {}).catch((e) => e);

    expect(error.codigo).toBe('X');
    expect(error).not.toHaveProperty('detalles');
  });
});
