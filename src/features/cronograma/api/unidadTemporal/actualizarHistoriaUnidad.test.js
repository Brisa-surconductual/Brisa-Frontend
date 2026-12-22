import { beforeEach, describe, expect, it, vi } from 'vitest';
import { esApiErrorNormalizado } from '@/shared/utils/apiError.js';
import { actualizarHistoriaUnidad } from './actualizarHistoriaUnidad.js';

const { patch } = vi.hoisted(() => ({ patch: vi.fn() }));
vi.mock('@/shared/utils/apiClient.jsx', () => ({ apiClient: { patch } }));

describe('RF-09/RF-20: cliente de edición de historia', () => {
  beforeEach(() => { patch.mockReset(); });

  it.each([true, false])('envía la marca %s como booleano con el identificador de unidad', async (tieneHistoria) => {
    const data = { id_unidad_temporal: 'u-1', nombre_unidad: 'Semana 1', tiene_historia: tieneHistoria };
    patch.mockResolvedValue({ data });
    await expect(actualizarHistoriaUnidad('u-1', tieneHistoria)).resolves.toEqual(data);
    expect(patch).toHaveBeenCalledWith('/v1/m04/unidades/u-1', { tiene_historia: tieneHistoria });
  });

  it.each([403, 409])('conserva el estado HTTP y el mensaje normalizado de %s', async (status) => {
    patch.mockRejectedValue({ response: { status, data: { message: 'Unidad no editable.' } } });
    const error = await actualizarHistoriaUnidad('u-1', true).catch((caught) => caught);
    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status, mensaje: 'Unidad no editable.' });
  });
});
