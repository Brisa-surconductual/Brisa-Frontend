import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { activateNotificationMessage } from './activateNotificationMessage.js';
import { createNotificationMessage } from './createNotificationMessage.js';
import { deactivateNotificationMessage } from './deactivateNotificationMessage.js';
import { getRestrictedTerms } from './getRestrictedTerms.js';
import { listNotificationMessages } from './listNotificationMessages.js';
import { saveRestrictedTerms } from './saveRestrictedTerms.js';
import { updateNotificationMessage } from './updateNotificationMessage.js';

vi.mock('@/shared/utils/apiClient.jsx', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn() },
}));

const base = /\/admin\/notificaciones/.source;
const values = {
  type: 'MOTIVACIONAL',
  content: 'Hola',
  moments: ['NOCHE'],
};

beforeEach(() => vi.resetAllMocks());

describe('API del banco de mensajes', () => {
  it('lista traduciendo el contrato y sin enviar los filtros «todos»', async () => {
    apiClient.get.mockResolvedValue({
      data: {
        items: [
          {
            id_mensaje: 'm1',
            estado: 'INACTIVO',
            tipo_mensaje: 'MOTIVACIONAL',
            contenido_mensaje: 'Hola',
            momentos_entrega: [],
            fecha_actualizacion: '2026-12-13T10:00:00.000Z',
          },
        ],
        total: 1,
        offset: 0,
        limit: 20,
      },
    });

    await expect(
      listNotificationMessages({ type: '', state: '', offset: 0 }),
    ).resolves.toEqual({
      items: [
        {
          id: 'm1',
          state: 'INACTIVO',
          type: 'MOTIVACIONAL',
          content: 'Hola',
          moments: [],
          updatedAt: '2026-12-13T10:00:00.000Z',
        },
      ],
      total: 1,
      offset: 0,
    });
    const [url, config] = apiClient.get.mock.calls[0];

    expect(url).toMatch(new RegExp(`${base}/mensajes$`));
    expect(config.params).toEqual({ offset: 0, limit: 20 });
  });

  it('envía los filtros elegidos', async () => {
    apiClient.get.mockResolvedValue({
      data: { items: [], total: 0, offset: 20 },
    });

    await listNotificationMessages({
      type: 'MOTIVACIONAL',
      state: 'ACTIVO',
      offset: 20,
    });

    expect(apiClient.get.mock.calls[0][1].params).toEqual({
      tipo_mensaje: 'MOTIVACIONAL',
      estado: 'ACTIVO',
      offset: 20,
      limit: 20,
    });
  });

  it('crea, edita y cambia el estado con las rutas del contrato', async () => {
    apiClient.post.mockResolvedValue({ data: {} });
    apiClient.patch.mockResolvedValue({ data: {} });

    await createNotificationMessage(values);
    await updateNotificationMessage('m1', values);
    await activateNotificationMessage('m1');
    await deactivateNotificationMessage('m1');

    const payload = {
      tipo_mensaje: 'MOTIVACIONAL',
      contenido_mensaje: 'Hola',
      momentos_entrega: ['NOCHE'],
    };

    expect(apiClient.post.mock.calls[0][0]).toMatch(
      new RegExp(`${base}/mensajes$`),
    );
    expect(apiClient.post.mock.calls[0][1]).toEqual(payload);
    expect(apiClient.patch.mock.calls[0][0]).toMatch(/\/mensajes\/m1$/);
    expect(apiClient.patch.mock.calls[0][1]).toEqual(payload);
    expect(apiClient.post.mock.calls[1][0]).toMatch(/\/mensajes\/m1\/activar$/);
    expect(apiClient.post.mock.calls[2][0]).toMatch(
      /\/mensajes\/m1\/inactivar$/,
    );
  });

  it('lanza el error con los términos que impiden activar', async () => {
    apiClient.post.mockRejectedValue({
      response: {
        status: 400,
        data: {
          codigo: 'TERMINOS_RESTRINGIDOS',
          terminos_detectados: ['vapeo'],
        },
      },
    });

    await expect(activateNotificationMessage('m1')).rejects.toMatchObject({
      codigo: 'TERMINOS_RESTRINGIDOS',
      terminos_detectados: ['vapeo'],
    });
  });

  it('consulta y guarda los términos con los mensajes afectados', async () => {
    apiClient.get.mockResolvedValue({
      data: { terminos: ['vapeo'], fecha_actualizacion: 'f1' },
    });
    apiClient.put.mockResolvedValue({
      data: {
        terminos: ['vapeo', 'paso'],
        fecha_actualizacion: 'f2',
        mensajes_activos_afectados: [
          {
            id_mensaje: 'm1',
            contenido_mensaje: 'Un paso',
            terminos_detectados: ['paso'],
            tipo_mensaje: 'MOTIVACIONAL',
            momentos_entrega: ['NOCHE'],
          },
        ],
      },
    });

    await expect(getRestrictedTerms()).resolves.toEqual({
      terms: ['vapeo'],
      updatedAt: 'f1',
    });
    await expect(saveRestrictedTerms(['vapeo', 'paso'])).resolves.toEqual({
      terms: ['vapeo', 'paso'],
      updatedAt: 'f2',
      affected: [
        {
          id: 'm1',
          content: 'Un paso',
          terms: ['paso'],
          type: 'MOTIVACIONAL',
          moments: ['NOCHE'],
        },
      ],
    });
    expect(apiClient.put.mock.calls[0][0]).toMatch(
      new RegExp(`${base}/terminos-restringidos$`),
    );
    expect(apiClient.put.mock.calls[0][1]).toEqual({
      terminos: ['vapeo', 'paso'],
    });
  });
});
