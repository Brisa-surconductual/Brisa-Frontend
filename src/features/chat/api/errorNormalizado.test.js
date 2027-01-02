import { AxiosError, CanceledError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { esApiErrorNormalizado } from '@/shared/utils/apiError.js';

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

// No hacen peticiones.
const SIN_PETICION = Object.freeze([
  './arbolPersonalizado/rutaArbolesPersonalizados.js',
  './chatApiUtils.js',
  './errorRespuestaInvalida.js',
]);

const ID = '11111111-1111-4111-8111-111111111111';

// Comprueban la forma de la respuesta: un 200 inesperado es
// RESPUESTA_INVALIDA.
const VALIDAN_RESPUESTA = Object.freeze({
  './arbol/actualizarNodo.js': [ID, {}],
  './arbol/actualizarTransicion.js': [ID, {}],
  './arbol/archivarFlujo.js': [ID],
  './arbol/clonarVersionFlujo.js': [ID],
  './arbol/crearFlujoGrupal.js': [{ nombre: 'QA' }],
  './arbol/crearFlujoSos.js': [{ nombre: 'QA' }],
  './arbol/crearNodo.js': [ID, {}],
  './arbol/crearTransicion.js': [ID, {}],
  './arbol/listarFlujos.js': [],
  './arbol/listarTodosLosFlujos.js': [],
  './arbol/obtenerArbolFlujo.js': [ID],
  './arbol/obtenerCatalogos.js': [],
  './arbol/publicarFlujo.js': [ID],
  './arbolPersonalizado/archivarArbolPersonalizado.js': [ID],
  './arbolPersonalizado/crearArbolPersonalizado.js': [{ nombre: 'QA' }],
  './arbolPersonalizado/listarArbolesPersonalizados.js': [],
  './arbolPersonalizado/nuevaVersionArbolPersonalizado.js': [ID],
  './arbolPersonalizado/operarArbol.js': [ID, 'publicar'],
  './arbolPersonalizado/publicarArbolPersonalizado.js': [ID],
  './modalidad/habilitarModalidadPersonalizada.js': [],
  './modalidad/obtenerElegibilidadModalidad.js': [],
  './sesion/iniciarSesionConversacional.js': [],
  './taxonomia/cambiarEstadoVariableTaxonomia.js': ['QA', true],
  './taxonomia/crearVariableTaxonomia.js': [{ codigo: 'QA' }],
  './taxonomia/listarTaxonomiaVariables.js': [],
  './unidad/listarUnidades.js': [],
});

// Entregan la respuesta tal cual; la comprueba quien la mapea.
const SIN_VALIDAR = Object.freeze({
  './sesion/enviarRespuesta.js': [ID, { id_nodo: 'n-1' }],
  './sesion/obtenerHistorialInteracciones.js': [ID],
  './sesion/obtenerNodoActual.js': [ID],
  './sesion/reportarErrorCliente.js': [{ codigo: 'SIN_CONEXION' }],
  './sos/activarSos.js': [],
  './sos/finalizarSos.js': [ID, 'COMPLETADA'],
});

const ARGUMENTOS = Object.freeze({ ...VALIDAN_RESPUESTA, ...SIN_VALIDAR });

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

describe('Errores normalizados en chat/api', () => {
  it('cada archivo está registrado y exporta una sola función', () => {
    expect(Object.keys(ARCHIVOS).sort()).toEqual(
      [...Object.keys(ARGUMENTOS), ...SIN_PETICION].sort(),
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
        {
          statusCode: 409,
          codigo: 'CONFLICTO_QA',
          message: 'Motivo.',
          detalles: { id_flujo: 'f-1' },
        },
        {
          codigo: 'CONFLICTO_QA',
          mensaje: 'Motivo.',
          detalles: { id_flujo: 'f-1' },
          reintentable: false,
        },
      ],
      [
        400,
        {
          message: ['Falta el nombre.', 'Texto largo.'],
          error: 'Bad Request',
          statusCode: 400,
        },
        {
          codigo: 'DESCONOCIDO',
          mensaje: 'Falta el nombre. Texto largo.',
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
      'conserva status, codigo, mensaje y detalles de un %i',
      async (status, data, esperado) => {
        fallarCon(respuesta(status, data));
        const error = await capturar(ruta);

        expect(esApiErrorNormalizado(error)).toBe(true);
        expect(error).toMatchObject({ status, ...esperado });
        expect(error).not.toHaveProperty('code');
      },
    );

    it('una cancelación no se convierte en SIN_CONEXION', async () => {
      const cancelacion = new CanceledError('canceled');
      fallarCon(() => cancelacion);

      expect(await capturar(ruta)).toBe(cancelacion);
    });
  });

  it.each(Object.keys(VALIDAN_RESPUESTA))(
    '%s: un 200 con forma inesperada es RESPUESTA_INVALIDA, no SIN_CONEXION',
    async (ruta) => {
      apiClient.defaults.adapter = vi.fn(async (config) => ({
        status: 200,
        data: {},
        headers: {},
        config,
      }));
      const error = await capturar(ruta);

      expect(esApiErrorNormalizado(error)).toBe(true);
      expect(error).toMatchObject({
        status: 200,
        codigo: 'RESPUESTA_INVALIDA',
        mensaje: '',
        reintentable: false,
      });
    },
  );
});

describe('Código del módulo chat', () => {
  const rutasCon = (patron) =>
    Object.keys(FUENTES)
      .filter((ruta) => patron.test(FUENTES[ruta]))
      .sort();

  it('lee todo el módulo', () => {
    expect(Object.keys(FUENTES)).toContain('../services/sos/controladorSos.js');
  });

  it.each([
    ['usa console (C-ERR-11)', /\bconsole\b/],
    ['lee error.response (C-ERR-6)', /\.response\b/],
    ['usa el normalizador anterior', /ChatApiError|backendMessage/],
  ])('ningún archivo %s', (_, patron) => {
    expect(rutasCon(patron)).toEqual([]);
  });

  it('solo el almacenamiento local (ChatStorageError) usa `code`', () => {
    expect(rutasCon(/\.code\b/)).toEqual([
      '../pages/ChatOfflinePage/utils/conversacionOffline.js',
      '../services/sincronizacion/coordinadorSincronizacion.js',
      '../storage/chatStorageError.js',
    ]);
  });
});
