import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { esApiErrorNormalizado } from '@/shared/utils/apiError.js';

import {
  NETWORK_ERROR,
  createStorage,
  installFakeBackend,
  reply,
} from '../test-utils/fakeBackend.js';
import { iniciarSesion } from './inicioSesion.jsx';
import { obtenerConsentimiento } from './obtenerConsetimiento.jsx';
import { obtenerEstadisticasPrograma } from './obtenerEstadisticasPrograma.js';
import { registroUsuario } from './resgistratio.jsx';
import { validarConsentimiento } from './validacionConsetimeinto.jsx';

// Función, final de la URL y llamada. `sesion`, `logout` y
// `actividadSesion` siguen lanzando el error de axios: `app/` lo lee.
const FUNCTIONS = [
  [
    'iniciarSesion',
    '/usuarios/iniciar-sesion',
    () => iniciarSesion({ email: 'qa@example.com', password: 'Clave123!' }),
  ],
  [
    'obtenerConsentimiento',
    '/usuarios/consetimeinto-vigente',
    obtenerConsentimiento,
  ],
  [
    'validarConsentimiento',
    '/usuarios/actualizar-consentimiento',
    () => validarConsentimiento({}),
  ],
  ['registroUsuario', '/usuarios/crear/estudiante', () => registroUsuario({})],
  [
    'obtenerEstadisticasPrograma',
    '/usuarios/estadisticas-programa',
    obtenerEstadisticasPrograma,
  ],
];

let backend;

beforeEach(() => {
  backend = installFakeBackend();
  vi.stubGlobal('localStorage', createStorage());
});
afterEach(() => {
  backend.restore();
  vi.unstubAllGlobals();
});

const failure = (call) =>
  call().then(
    () => expect.unreachable('La función no lanzó el error.'),
    (error) => error,
  );

describe.each(FUNCTIONS)('%s lanza el error normalizado', (_, path, call) => {
  it('con el status, el codigo y el mensaje del backend', async () => {
    backend.routes = {
      [path]: reply(409, { codigo: 'UN_CODIGO', message: 'Mensaje.' }),
    };
    const error = await failure(call);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({
      status: 409,
      codigo: 'UN_CODIGO',
      mensaje: 'Mensaje.',
    });
  });

  it('sin conexión', async () => {
    backend.routes = { [path]: NETWORK_ERROR };
    const error = await failure(call);

    expect(esApiErrorNormalizado(error)).toBe(true);
    expect(error).toMatchObject({ status: null, codigo: 'SIN_CONEXION' });
  });
});

it('iniciarSesion: un fallo de localStorage no se presenta como sin conexión', async () => {
  const storageError = new Error('QuotaExceededError');
  backend.routes = {
    '/usuarios/iniciar-sesion': reply(200, { csrfToken: 'csrf' }),
  };
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {
      throw storageError;
    },
  });

  expect(await failure(FUNCTIONS[0][2])).toBe(storageError);
});
