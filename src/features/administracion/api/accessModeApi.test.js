import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { changeAccessMode, getAccessMode } from './accessModeApi.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), put: vi.fn() },
}));

const PATH = '/admin/configuracion/acceso-individual';
const DATE = '2026-12-10T05:00:00.000Z';
const failWith = (status, data) => ({ response: { status, data } });

beforeEach(() => vi.resetAllMocks());

describe('getAccessMode', () => {
  it('normaliza la modalidad vigente', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        modalidad: 'ABIERTA',
        fecha_actualizacion: DATE,
        actualizado_por: null,
      },
    });

    await expect(getAccessMode()).resolves.toEqual({
      mode: 'ABIERTA',
      updatedAt: DATE,
      updatedBy: null,
    });
    expect(apiClient.get).toHaveBeenCalledWith(PATH);
  });

  it('rechaza una modalidad desconocida en lugar de asumir una', async () => {
    apiClient.get.mockResolvedValue({ data: { modalidad: 'OTRA' } });

    await expect(getAccessMode()).rejects.toThrow('modalidad');
  });

  it('entrega los errores normalizados', async () => {
    apiClient.get.mockRejectedValue(failWith(500, { codigo: 'X' }));

    await expect(getAccessMode()).rejects.toMatchObject({
      status: 500,
      codigo: 'X',
    });
  });
});

describe('changeAccessMode', () => {
  it('PUT con la modalidad y devuelve si hubo cambio', async () => {
    apiClient.put.mockResolvedValue({
      data: {
        modalidad: 'POR_PERMISO',
        modalidad_anterior: 'ABIERTA',
        cambio: true,
        fecha_actualizacion: DATE,
      },
    });

    await expect(changeAccessMode('POR_PERMISO')).resolves.toEqual({
      ok: true,
      mode: 'POR_PERMISO',
      changed: true,
    });
    expect(apiClient.put).toHaveBeenCalledWith(PATH, {
      modalidad: 'POR_PERMISO',
    });
  });

  it.each(['SIN_PERMISO_CAMBIAR_MODALIDAD', 'CSRF_TOKEN_INVALIDO'])(
    'devuelve el rechazo 403 %s con su mensaje',
    async (codigo) => {
      apiClient.put.mockRejectedValue(
        failWith(403, { codigo, mensaje: 'No puede.' }),
      );

      await expect(changeAccessMode('ABIERTA')).resolves.toEqual({
        ok: false,
        status: 403,
        codigo,
        mensaje: 'No puede.',
      });
    },
  );

  it('relanza cualquier otro fallo', async () => {
    apiClient.put.mockRejectedValue(failWith(500, {}));

    await expect(changeAccessMode('ABIERTA')).rejects.toMatchObject({
      status: 500,
    });
  });
});
