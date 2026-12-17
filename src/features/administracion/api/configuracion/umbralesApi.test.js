import { readFileSync } from 'node:fs';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiClient } from '@/shared/utils/apiClient.jsx';

import { actualizarUmbral } from './actualizarUmbral.js';
import { listarUmbrales } from './listarUmbrales.js';

/*
 * Adaptadores HTTP de RF-79 / RF-136 con el apiClient REAL (sus
 * interceptores incluidos) y un transporte simulado: ninguna petición
 * sale de la prueba. Datos sintéticos.
 */
const CSRF = 'csrf-sintetico-123';

let calls;
let reply;
let originalAdapter;

beforeEach(() => {
  calls = [];
  reply = () => ({ status: 200, data: { items: [] } });
  originalAdapter = apiClient.defaults.adapter;
  apiClient.defaults.adapter = async (config) => {
    calls.push(config);
    const { status, data } = reply(config);
    const response = { status, data, headers: {}, config, statusText: '' };
    if (status >= 400) {
      const error = new Error(`HTTP ${status}`);
      error.response = response;
      error.config = config;
      throw error;
    }
    return response;
  };
  vi.stubGlobal('localStorage', { getItem: (key) => (key === 'csrfToken' ? CSRF : null) });
});

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  vi.unstubAllGlobals();
});

const BODY = Object.freeze({
  valor_nuevo: 4,
  valor_anterior_esperado: 3,
  justificacion_cambio: 'Acordado con psicología',
});

describe('GET /admin/configuracion/umbrales', () => {
  it('consulta con el cliente común y devuelve el cuerpo tal cual', async () => {
    const data = { items: [{ tipo_umbral: 'CRAVING_ELEVADO' }] };
    reply = () => ({ status: 200, data });
    const controller = new AbortController();

    await expect(listarUmbrales({ signal: controller.signal })).resolves.toBe(data);
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('get');
    expect(calls[0].url).toBe('/admin/configuracion/umbrales');
    expect(calls[0].signal).toBe(controller.signal);
    expect(calls[0].withCredentials).toBe(true);
  });

  it('normaliza el error con el mensaje del backend', async () => {
    const mensaje = 'El módulo de seguimiento no se encuentra disponible en este momento.';
    reply = () => ({ status: 503, data: { codigo: 'M05_NO_DISPONIBLE', mensaje } });

    await expect(listarUmbrales()).rejects.toMatchObject({ status: 503, codigo: 'M05_NO_DISPONIBLE', mensaje });
  });
});

describe('PATCH /admin/configuracion/umbrales/:tipo_umbral', () => {
  it('usa PATCH (no PUT), con la cookie de sesión y la cabecera X-CSRF-Token del mecanismo existente', async () => {
    reply = () => ({ status: 200, data: { cambio_aplicado: true } });

    await actualizarUmbral('CRAVING_ELEVADO', BODY);

    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('patch');
    expect(calls[0].url).toBe('/admin/configuracion/umbrales/CRAVING_ELEVADO');
    expect(calls[0].withCredentials).toBe(true);
    expect(calls[0].headers['X-CSRF-Token']).toBe(CSRF);
  });

  it('envía exactamente el cuerpo recibido', async () => {
    reply = () => ({ status: 200, data: {} });

    await actualizarUmbral('CRAVING_ELEVADO', BODY);

    expect(JSON.parse(calls[0].data)).toEqual(BODY);
  });

  it('codifica el tipo en la ruta', async () => {
    await actualizarUmbral('A/B', BODY);
    expect(calls[0].url).toBe('/admin/configuracion/umbrales/A%2FB');
  });

  it('un error se normaliza con el texto exacto del campo message y no se reintenta', async () => {
    const message = 'El valor del parámetro cambió; recargue y vuelva a intentarlo.';
    reply = () => ({ status: 409, data: { status: 409, codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL', message } });

    await expect(actualizarUmbral('CRAVING_ELEVADO', BODY)).rejects.toMatchObject({
      status: 409,
      codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL',
      mensaje: message,
    });
    expect(calls).toHaveLength(1);
  });

  it('sin respuesta (red) queda como SIN_CONEXION, sin reintentar', async () => {
    apiClient.defaults.adapter = async (config) => {
      calls.push(config);
      throw Object.assign(new Error('Network Error'), { config });
    };

    await expect(actualizarUmbral('CRAVING_ELEVADO', BODY)).rejects.toMatchObject({ status: null, codigo: 'SIN_CONEXION' });
    expect(calls).toHaveLength(1);
  });
});

describe('Código de los adaptadores', () => {
  const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

  it('no usan PUT ni leen o guardan tokens por su cuenta', () => {
    for (const name of ['listarUmbrales.js', 'actualizarUmbral.js']) {
      const code = read(name);
      expect(code).not.toMatch(/\.put\s*\(/);
      expect(code).not.toMatch(/localStorage|sessionStorage|document\.cookie|headers\s*:/);
      expect(code).not.toMatch(/\bfetch\s*\(|console\./);
    }
  });
});
