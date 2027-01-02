import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, CanceledError } from 'axios';

import { apiClient } from '@/shared/utils/apiClient.jsx';
import { esApiErrorNormalizado } from '@/shared/utils/apiError.js';

import { obtenerCronogramaAsignado } from './pausasAdministrativas/obtenerCronogramaAsignado.js';

/*
 * Toda función de `api/` lanza el error normalizado (C-ARQ-3, C-API-4).
 * Se usa el `apiClient` real con un adaptador simulado: el error que llega
 * a la función es el que construye axios. Un archivo nuevo sin registrar
 * aquí hace fallar la prueba.
 */
const ARCHIVOS = import.meta.glob(['./**/*.{js,jsx}', '!./**/*.test.*'], {
  eager: true,
});

// Usa `fetch` contra una URL firmada: no pasa por el backend.
const EXCLUIDOS = Object.freeze(['./recursoContenido/subirRecursoFirmado.jsx']);

const ARGUMENTOS = Object.freeze({
  './InfoTemporal/getTemporalLocationByUser.jsx': ['u-1'],
  './InfoTemporal/getTemporalLocations.jsx': [],
  './contenido/actualizarContenido.jsx': [{ id: 'c-1' }],
  './contenido/crearContenido.jsx': [{ name: 'QA' }],
  './contenido/eliminarContenido.jsx': ['c-1'],
  './contenido/obtenerCatalogoContenidos.jsx': [],
  './contenidoUnidadTemporal/asociarContenidoUnidadTemporal.jsx': [{ contentId: 'c-1' }],
  './contenidoUnidadTemporal/eliminarAsociacionContenidoUnidadTemporal.jsx': ['a-1'],
  './contenidoUnidadTemporal/obtenerContenidosUnidadTemporal.jsx': [{ scheduleId: 's-1' }],
  './contenidoVigente/listarUbicacionesTemporalesParticipantes.jsx': [],
  './contenidoVigente/obtenerContenidoVigenteUsuario.jsx': ['u-1'],
  './contenidoVigente/obtenerMiContenidoVigente.jsx': [],
  './contenidoVigente/obtenerUbicacionTemporalParticipante.jsx': ['u-1'],
  './cronograma/activarCronograma.js': ['s-1'],
  './cronograma/crearCronograma.jsx': [{}],
  './cronograma/listSchedule.jsx': [],
  './cronograma/obtenerMiCronograma.js': [],
  './pausasAdministrativas/annularAdministrativeBreal.jsx': ['u-1', 'p-1'],
  './pausasAdministrativas/getAdministrativeBreak.jsx': [],
  './pausasAdministrativas/obtenerCronogramaAsignado.js': ['u-1'],
  './pausasAdministrativas/registerAdministartiveBreak.jsx': ['u-1', {}],
  './pausasAdministrativas/searcherStudents.jsx': ['ana'],
  './recursoContenido/actualizarRecursoContenido.jsx': [{ resourceId: 'r-1' }],
  './recursoContenido/crearRecursoContenido.jsx': [{ contentId: 'c-1' }],
  './recursoContenido/eliminarRecursoContenido.jsx': ['r-1'],
  './recursoContenido/listarModulosDestino.jsx': [],
  './recursoContenido/listarRecursosContenido.jsx': ['c-1'],
  './recursoContenido/reordenarRecursosContenido.jsx': [{ contentId: 'c-1' }],
  './recursoContenido/solicitarUrlSubidaRecurso.jsx': [{ contentId: 'c-1' }],
  './unidadTemporal/actualizarHistoriaUnidad.js': ['u-1', true],
  './unidadTemporal/crearUnidadTemporal.jsx': [{}],
  './unidadTemporal/delelteUnitTemporal.jsx': ['u-1'],
  './unidadTemporal/getUnitTemporalByShulde.jsx': ['s-1'],
  './unidadTemporal/updateUnitTemporal.jsx': [{}],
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

describe('Errores normalizados en cronograma/api', () => {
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
      fallarCon((config) => new AxiosError('Network Error', AxiosError.ERR_NETWORK, config));
      const error = await capturar(ruta);

      expect(esApiErrorNormalizado(error)).toBe(true);
      expect(error).toMatchObject({
        status: null,
        codigo: 'SIN_CONEXION',
        mensaje: '',
        reintentable: true,
      });
    });

    // Las formas de cuerpo que envía hoy el backend.
    it.each([
      [
        409,
        { statusCode: 409, error: 'Conflict', codigo: 'CONTENIDO_USADO_EN_FLUJO', message: 'Motivo.' },
        { codigo: 'CONTENIDO_USADO_EN_FLUJO', mensaje: 'Motivo.', reintentable: false },
      ],
      [
        404,
        { message: 'Cronograma no encontrado.', error: 'Not Found', statusCode: 404 },
        { codigo: 'DESCONOCIDO', mensaje: 'Cronograma no encontrado.', reintentable: false },
      ],
      [
        400,
        { message: ['Falta el nombre.', 'Fecha inválida.'], error: 'Bad Request', statusCode: 400 },
        { codigo: 'DESCONOCIDO', mensaje: 'Falta el nombre. Fecha inválida.', reintentable: false },
      ],
      [
        500,
        { statusCode: 500, message: 'Internal server error' },
        { codigo: 'DESCONOCIDO', mensaje: 'Internal server error', reintentable: true },
      ],
    ])('conserva status, codigo y mensaje de un %i', async (status, data, esperado) => {
      fallarCon(respuesta(status, data));
      const error = await capturar(ruta);

      expect(esApiErrorNormalizado(error)).toBe(true);
      expect(error).toMatchObject({ status, ...esperado });
    });

    it('una cancelación no se convierte en SIN_CONEXION', async () => {
      const cancelacion = new CanceledError('canceled');
      fallarCon(() => cancelacion);

      expect(await capturar(ruta)).toBe(cancelacion);
    });
  });

  it('abortar con AbortController rechaza con la cancelación de axios', async () => {
    const controller = new AbortController();
    apiClient.defaults.adapter = () => new Promise(() => {});
    controller.abort();

    await expect(
      obtenerCronogramaAsignado('u-1', { signal: controller.signal }),
    ).rejects.toBeInstanceOf(CanceledError);
  });

  it('getTemporalLocations no imprime la respuesta', async () => {
    const consola = ['log', 'warn', 'error'].map((metodo) =>
      vi.spyOn(console, metodo).mockImplementation(() => {}),
    );
    fallarCon(respuesta(500, { message: 'Dato del participante' }));
    await capturar('./InfoTemporal/getTemporalLocations.jsx');

    consola.forEach((espia) => {
      expect(espia).not.toHaveBeenCalled();
      espia.mockRestore();
    });
  });
});
