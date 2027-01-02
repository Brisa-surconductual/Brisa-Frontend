import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AxiosError, CanceledError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { esApiErrorNormalizado, toApiError } from '@/shared/utils/apiError.js';

import { MessageErrorAlert } from '../components/MessageErrorAlert/index.js';

/*
 * Toda función de `api/` lanza el error normalizado (C-ARQ-3, C-API-4).
 * Se usa el `apiClient` real con un adaptador simulado: el error que llega
 * a la función es el que construye axios. Un archivo nuevo sin registrar
 * aquí hace fallar la prueba.
 */
const ARCHIVOS = import.meta.glob(['./**/*.{js,jsx}', '!./**/*.test.*'], {
  eager: true,
});

// Texto de todo el módulo, sin pruebas.
const FUENTES = import.meta.glob(['../**/*.{js,jsx}', '!../**/*.test.*'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

// Solo exportan una URL.
const EXCLUIDOS = Object.freeze([
  './adminNotificationsUrl.js',
  './adminSettingsUrl.js',
  './notificationsUrl.js',
]);

const MENSAJE = Object.freeze({
  type: 'MOTIVACIONAL',
  content: 'QA',
  moments: [],
});
const ENDPOINT = 'https://push.test/abc';

const ARGUMENTOS = Object.freeze({
  './activateNotificationMessage.js': ['m-1'],
  './checkPushSubscription.js': [ENDPOINT],
  './createNotificationMessage.js': [MENSAJE],
  './deactivateNotificationMessage.js': ['m-1'],
  './getNotificationPreference.js': [],
  './getNotificationSettings.js': [],
  './getRestrictedTerms.js': [],
  './listNotificationMessages.js': [],
  './registerPushSubscription.js': [{ endpoint: ENDPOINT }],
  './removePushSubscription.js': [ENDPOINT],
  './saveRestrictedTerms.js': [['qa']],
  './updateNotificationMessage.js': ['m-1', MENSAJE],
  './updateNotificationPreference.js': [true],
  './updateNotificationSetting.js': [{ type: 'INTERVALO_MINIMO', value: {} }],
});

const adaptadorOriginal = apiClient.defaults.adapter;

function fallarCon(crearError) {
  apiClient.defaults.adapter = vi.fn(async (config) => {
    throw crearError(config);
  });
}

const respuesta = (status, data) => (config) =>
  new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    { status, data, headers: {}, config },
  );

async function capturar(ruta) {
  const [funcion] = Object.values(ARCHIVOS[ruta]);
  const error = await funcion(...ARGUMENTOS[ruta]).then(
    () => expect.unreachable('La función no lanzó el error.'),
    (rechazo) => rechazo,
  );

  // La petición salió por `apiClient`: el error no es de la propia prueba.
  expect(apiClient.defaults.adapter).toHaveBeenCalledTimes(1);
  return error;
}

beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null }));

afterEach(() => {
  apiClient.defaults.adapter = adaptadorOriginal;
  vi.unstubAllGlobals();
});

describe('Errores normalizados en notifications/api', () => {
  it('cada archivo está registrado y exporta una sola función', () => {
    expect(Object.keys(ARCHIVOS).sort()).toEqual(
      [...Object.keys(ARGUMENTOS), ...EXCLUIDOS].sort(),
    );
    Object.entries(ARCHIVOS).forEach(([ruta, modulo]) =>
      expect(Object.keys(modulo), ruta).toHaveLength(1),
    );
  });

  describe.each(Object.keys(ARGUMENTOS))('%s', (ruta) => {
    it('sin respuesta lanza SIN_CONEXION', async () => {
      fallarCon(
        (config) =>
          new AxiosError('Network Error', AxiosError.ERR_NETWORK, config),
      );
      const error = await capturar(ruta);

      expect(esApiErrorNormalizado(error)).toBe(true);
      expect(error).toMatchObject({
        status: null,
        codigo: 'SIN_CONEXION',
        mensaje: '',
        reintentable: true,
      });
    });

    it.each([
      [
        409,
        { status: 409, codigo: 'CONFIGURACION_MODIFICADA', mensaje: 'Motivo.' },
        {
          codigo: 'CONFIGURACION_MODIFICADA',
          mensaje: 'Motivo.',
          reintentable: false,
        },
      ],
      [
        400,
        {
          message: ['Falta el tipo.', 'Texto largo.'],
          error: 'Bad Request',
          statusCode: 400,
        },
        {
          codigo: 'DESCONOCIDO',
          mensaje: 'Falta el tipo. Texto largo.',
          reintentable: false,
        },
      ],
      [
        500,
        { statusCode: 500, message: 'Internal server error' },
        {
          codigo: 'DESCONOCIDO',
          mensaje: 'Internal server error',
          reintentable: true,
        },
      ],
    ])(
      'conserva status, codigo y mensaje de un %i',
      async (status, data, esperado) => {
        fallarCon(respuesta(status, data));
        const error = await capturar(ruta);

        expect(esApiErrorNormalizado(error)).toBe(true);
        expect(error).toMatchObject({ status, ...esperado });
      },
    );

    it('los términos de un 400 llegan hasta el aviso, también al renormalizar', async () => {
      fallarCon(
        respuesta(400, {
          status: 400,
          codigo: 'TERMINOS_RESTRINGIDOS',
          mensaje: 'Contiene términos restringidos.',
          terminos_detectados: ['uno', 'dos'],
        }),
      );
      const error = toApiError(await capturar(ruta));

      expect(
        renderToStaticMarkup(createElement(MessageErrorAlert, { error })),
      ).toContain('Términos detectados: uno, dos');
    });

    it('una cancelación no se convierte en SIN_CONEXION', async () => {
      const cancelacion = new CanceledError('canceled');
      fallarCon(() => cancelacion);

      expect(await capturar(ruta)).toBe(cancelacion);
    });
  });
});

describe('Código del módulo notifications', () => {
  it.each([
    ['usa console (C-ERR-11)', /\bconsole\b/],
    ['lee error.response (C-ERR-6)', /\.response\b/],
  ])('ningún archivo %s', (_, patron) => {
    const rutas = Object.keys(FUENTES);

    expect(rutas).toContain('../utils/pushStore.js');
    expect(rutas.filter((ruta) => patron.test(FUENTES[ruta]))).toEqual([]);
  });
});
