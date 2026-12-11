import { beforeEach, describe, expect, it, vi } from 'vitest';

import { listarTodosLosFlujos } from './listarTodosLosFlujos.js';

const listarFlujos = vi.hoisted(() => vi.fn());

vi.mock('./listarFlujos.js', () => ({ listarFlujos }));

beforeEach(() => {
  listarFlujos.mockReset();
});

describe('listarTodosLosFlujos', () => {
  it('con más de 100 flujos pide las páginas que falten', async () => {
    const flujos = Array.from({ length: 150 }, (_, i) => ({ id_flujo: i }));
    listarFlujos.mockImplementation(async ({ page, pageSize }) => ({
      items: flujos.slice((page - 1) * pageSize, page * pageSize),
      meta: { total: flujos.length },
    }));

    expect(await listarTodosLosFlujos({ modalidad: 'GRUPAL' })).toEqual(flujos);
    expect(listarFlujos).toHaveBeenCalledTimes(2);
    expect(listarFlujos).toHaveBeenCalledWith({
      modalidad: 'GRUPAL',
      page: 1,
      pageSize: 100,
    });
  });

  it('sin flujos termina en la primera página', async () => {
    listarFlujos.mockResolvedValue({ items: [], meta: { total: 0 } });

    expect(await listarTodosLosFlujos()).toEqual([]);
    expect(listarFlujos).toHaveBeenCalledTimes(1);
  });
});
