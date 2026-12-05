import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { registrarEntrada } from './registrarEntrada.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { post: vi.fn() },
}));

const entrada = {
  texto: 'Hoy sentí ansiedad',
  codigoEstado: 'ANSIOSO',
  nivel: 3,
  noSeguro: false,
  idSugerencia: null,
};

const conRespuesta = (status, data) => ({ response: { status, data } });

beforeEach(() => vi.resetAllMocks());

describe('registrarEntrada', () => {
  it('envía el cuerpo exacto del contrato y traduce la respuesta', async () => {
    apiClient.post.mockResolvedValue({
      data: {
        id_entrada: 'e1',
        fecha_hora_registro: '2026-12-02T10:00:00.000Z',
      },
    });

    await expect(registrarEntrada(entrada)).resolves.toEqual({
      idEntrada: 'e1',
      fechaHoraRegistro: '2026-12-02T10:00:00.000Z',
    });
    expect(apiClient.post).toHaveBeenCalledWith('/diario/entradas', {
      contenido_texto: 'Hoy sentí ansiedad',
      codigo_estado: 'ANSIOSO',
      nivel_deseo_consumo: 3,
      deseo_no_seguro: false,
      id_sugerencia: null,
      conteo_cliente_palabras: 3,
    });
  });

  it('conserva `detalle` del 400 por límite', async () => {
    apiClient.post.mockRejectedValue(
      conRespuesta(400, {
        status: 400,
        codigo: 'DIARIO_TEXTO_FUERA_DE_LIMITE',
        mensaje: 'La entrada supera el máximo de palabras.',
        detalle: { palabras: 101, limite: 100 },
      }),
    );

    await expect(registrarEntrada(entrada)).rejects.toMatchObject({
      status: 400,
      codigo: 'DIARIO_TEXTO_FUERA_DE_LIMITE',
      detalle: { palabras: 101, limite: 100 },
    });
  });

  it('409 de sugerencia llega con su codigo', async () => {
    apiClient.post.mockRejectedValue(
      conRespuesta(409, {
        status: 409,
        codigo: 'DIARIO_SUGERENCIA_INVALIDA',
        mensaje: 'La sugerencia no existe',
      }),
    );

    await expect(registrarEntrada(entrada)).rejects.toMatchObject({
      status: 409,
      codigo: 'DIARIO_SUGERENCIA_INVALIDA',
    });
  });

  it('sin respuesta del servidor es SIN_CONEXION y reintentable', async () => {
    apiClient.post.mockRejectedValue(new Error('Network Error'));

    await expect(registrarEntrada(entrada)).rejects.toMatchObject({
      codigo: 'SIN_CONEXION',
      reintentable: true,
    });
  });

  it('un 403 de CSRF (sin codigo) queda como DESCONOCIDO', async () => {
    apiClient.post.mockRejectedValue(
      conRespuesta(403, { statusCode: 403, message: 'Forbidden' }),
    );

    await expect(registrarEntrada(entrada)).rejects.toMatchObject({
      status: 403,
      codigo: 'DESCONOCIDO',
    });
  });
});
