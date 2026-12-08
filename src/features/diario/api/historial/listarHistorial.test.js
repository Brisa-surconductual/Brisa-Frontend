import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { FILTROS_VACIOS } from '../../services/historialDiario.js';

import { listarHistorial } from './listarHistorial.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn() },
}));

beforeEach(() => vi.clearAllMocks());

describe('listarHistorial (RF-47)', () => {
  it('sin filtros solo envía offset', async () => {
    apiClient.get.mockResolvedValue({
      data: { items: [], total: 0, offset: 0, limit: 20 },
    });

    await listarHistorial({ ...FILTROS_VACIOS, offset: 0 });

    expect(apiClient.get).toHaveBeenCalledWith('/diario/entradas', {
      params: { offset: 0 },
    });
  });

  it('envía las fechas tal cual y nunca limit ni id_usuario', async () => {
    apiClient.get.mockResolvedValue({
      data: { items: [], total: 0, offset: 20, limit: 20 },
    });

    await listarHistorial({
      offset: 20,
      fechaInicio: '2026-11-28',
      fechaFin: '2026-11-29',
      codigoEstado: 'ANSIOSO',
      nivel: '3',
      limit: 100,
      id_usuario: 'otro',
      idUsuario: 'otro',
    });

    expect(apiClient.get.mock.calls[0][1].params).toStrictEqual({
      offset: 20,
      fecha_inicio: '2026-11-28',
      fecha_fin: '2026-11-29',
      codigo_estado: 'ANSIOSO',
      nivel_deseo_consumo: 3,
    });
  });

  it('un fallo sale normalizado', async () => {
    apiClient.get.mockRejectedValue({
      response: {
        status: 400,
        data: { codigo: 'DIARIO_CONSULTA_INVALIDA', mensaje: 'Del backend.' },
      },
    });

    await expect(
      listarHistorial({ ...FILTROS_VACIOS, offset: 0 }),
    ).rejects.toMatchObject({
      codigo: 'DIARIO_CONSULTA_INVALIDA',
      mensaje: 'Del backend.',
    });
  });
});
