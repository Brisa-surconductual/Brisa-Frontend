import { CanceledError, AxiosError, AxiosHeaders } from 'axios';
import settle from 'axios/unsafe/core/settle.js';

import { apiClient } from '@/shared/utils/apiClient.jsx';

/*
 * Solo para pruebas. Sustituye el adaptador de `apiClient`: las
 * funciones de `api/`, los interceptores y la construcción del error
 * son los reales, y no se simula ningún archivo de la feature.
 *
 * `routes` asocia el final de la URL con una respuesta, o con una
 * lista de respuestas que se consumen en orden (la última se repite).
 */
export const NETWORK_ERROR = Symbol('sin conexión');
// No responde nunca: solo termina si se cancela la solicitud.
export const PENDING = Symbol('sin respuesta');

export const reply = (status, data, headers = '') => ({
  status,
  data,
  headers,
});

export function installFakeBackend() {
  const previousAdapter = apiClient.defaults.adapter;
  const backend = { routes: {}, requests: [], cancelled: 0 };

  function nextReply(url) {
    const path = Object.keys(backend.routes).find((end) => url.endsWith(end));
    if (!path) throw new Error(`Ruta sin respuesta en la prueba: ${url}`);

    const replies = backend.routes[path];
    if (!Array.isArray(replies)) return replies;
    return replies.length > 1 ? replies.shift() : replies[0];
  }

  apiClient.defaults.adapter = (config) =>
    new Promise((resolve, reject) => {
      backend.requests.push({
        method: config.method,
        url: config.url,
        data: config.data ? JSON.parse(config.data) : undefined,
      });
      const answer = nextReply(config.url);
      const request = {};

      if (answer === NETWORK_ERROR) {
        reject(
          new AxiosError(
            'Network Error',
            AxiosError.ERR_NETWORK,
            config,
            request,
          ),
        );
        return;
      }

      if (answer === PENDING) {
        config.signal?.addEventListener('abort', () => {
          backend.cancelled += 1;
          reject(new CanceledError(null, config, request));
        });
        return;
      }

      // Como el adaptador del navegador: el cuerpo llega como texto y las
      // cabeceras, en un bloque que axios interpreta.
      settle(resolve, reject, {
        status: answer.status,
        statusText: '',
        data:
          typeof answer.data === 'string'
            ? answer.data
            : JSON.stringify(answer.data),
        headers: AxiosHeaders.from(answer.headers),
        config,
        request,
      });
    });

  backend.count = (path) =>
    backend.requests.filter(({ url }) => url.endsWith(path)).length;
  backend.restore = () => {
    apiClient.defaults.adapter = previousAdapter;
  };

  return backend;
}

// `localStorage` mínimo: las pruebas corren en node, sin navegador.
export function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));

  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
}
