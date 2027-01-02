import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { CHAT } from '@/shared/utils/constans.jsx';

import { crearFlujoSos } from './crearFlujoSos.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { post: vi.fn() },
}));

describe('crearFlujoSos (RF-43)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('crea el borrador por la ruta propia del SOS, solo con el nombre', async () => {
    apiClient.post.mockResolvedValue({
      data: { data: { id_flujo: 'f-sos', version: 2 } },
    });

    await expect(crearFlujoSos({ nombre: 'Ganas de vapear' })).resolves.toEqual(
      { id_flujo: 'f-sos', version: 2 },
    );
    expect(apiClient.post).toHaveBeenCalledWith(`${CHAT}/admin/flujos-sos`, {
      nombre: 'Ganas de vapear',
    });
  });

  it('una respuesta sin flujo es un error, no un éxito', async () => {
    apiClient.post.mockResolvedValue({ data: {}, status: 201 });

    await expect(crearFlujoSos({ nombre: 'x' })).rejects.toMatchObject({
      status: 201,
      codigo: 'RESPUESTA_INVALIDA',
    });
  });
});
