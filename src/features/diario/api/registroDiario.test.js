import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import {
  obtenerConfiguracion,
  obtenerEstadosEmocionales,
  registrarEntrada,
} from './registroDiario.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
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

describe('obtenerConfiguracion', () => {
  it('lee el límite de palabras', async () => {
    apiClient.get.mockResolvedValue({ data: { limite_palabras: 100 } });

    await expect(obtenerConfiguracion()).resolves.toEqual({
      limitePalabras: 100,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/diario/configuracion');
  });

  it.each([undefined, null, 0, 'cien'])(
    'límite inválido (%s) → error de carga genérico, no «0 / 0»',
    async (valor) => {
      apiClient.get.mockResolvedValue({ data: { limite_palabras: valor } });

      await expect(obtenerConfiguracion()).rejects.toMatchObject({
        codigo: 'DESCONOCIDO',
        mensaje: '',
        reintentable: true,
      });
    },
  );

  it('403 de consentimiento llega con su codigo', async () => {
    apiClient.get.mockRejectedValue(
      conRespuesta(403, {
        status: 403,
        codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
        mensaje: 'Debe aceptar',
      }),
    );

    await expect(obtenerConfiguracion()).rejects.toMatchObject({
      status: 403,
      codigo: 'DIARIO_CONSENTIMIENTO_NO_VIGENTE',
      mensaje: 'Debe aceptar',
    });
  });
});

describe('obtenerEstadosEmocionales', () => {
  it('conserva el orden del backend', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        version: 1,
        items: [
          { codigo_estado: 'ANSIOSO', etiqueta: 'Ansioso', orden: 1 },
          { codigo_estado: 'NO_SEGURO', etiqueta: 'No estoy seguro', orden: 6 },
        ],
      },
    });

    await expect(obtenerEstadosEmocionales()).resolves.toEqual([
      { codigo: 'ANSIOSO', etiqueta: 'Ansioso' },
      { codigo: 'NO_SEGURO', etiqueta: 'No estoy seguro' },
    ]);
    expect(apiClient.get).toHaveBeenCalledWith(
      '/diario/catalogos/estados-emocionales',
    );
  });
});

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
