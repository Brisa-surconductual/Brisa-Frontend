// El script en línea de index.html, ejecutado con un navegador falso.
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import {
  DARK_SCHEME_QUERY,
  PREFERENCIA_TEMA,
  THEME_COLOR,
  THEME_STORAGE_KEY,
} from './themeConstants.js';

const html = readFileSync('index.html', 'utf8');
const codigo = html.match(/<script data-tema>([\s\S]*?)<\/script>/)[1];

function arrancar({ guardado = null, oscuro, getItem } = {}) {
  const root = { setAttribute: vi.fn(), style: {} };
  const meta = { setAttribute: vi.fn() };
  const window = {
    localStorage: {
      getItem:
        getItem ?? ((clave) => (clave === THEME_STORAGE_KEY ? guardado : null)),
    },
    // `oscuro` sin definir = dispositivo sin matchMedia.
    matchMedia:
      oscuro === undefined
        ? undefined
        : (consulta) => ({
            matches: consulta === DARK_SCHEME_QUERY && oscuro,
          }),
  };
  const document = { documentElement: root, querySelector: () => meta };

  new Function('window', 'document', codigo)(window, document);

  return { root, meta };
}

const esperado = (root, meta, tema) => {
  const modo = tema === PREFERENCIA_TEMA.OSCURO ? 'dark' : 'light';

  expect(root.setAttribute).toHaveBeenCalledWith('data-theme', modo);
  expect(root.style.colorScheme).toBe(modo);
  expect(meta.setAttribute).toHaveBeenCalledWith('content', THEME_COLOR[tema]);
};

describe('script de tema de index.html', () => {
  it.each([
    [{ guardado: 'OSCURO', oscuro: false }, 'OSCURO'],
    [{ guardado: 'CLARO', oscuro: true }, 'CLARO'],
    [{ guardado: 'SISTEMA', oscuro: true }, 'OSCURO'],
    [{ guardado: null, oscuro: true }, 'OSCURO'],
    [{ guardado: 'dark', oscuro: false }, 'CLARO'],
    [{ guardado: null }, 'CLARO'],
  ])('%j aplica %s', (opciones, tema) => {
    const { root, meta } = arrancar(opciones);

    esperado(root, meta, tema);
  });

  it('si leer lanza un error, sigue al sistema', () => {
    const { root, meta } = arrancar({
      oscuro: true,
      getItem: () => {
        throw new Error('bloqueado');
      },
    });

    esperado(root, meta, 'OSCURO');
  });

  it('un fallo no detiene la carga', () => {
    expect(() =>
      new Function('window', 'document', codigo)({}, {}),
    ).not.toThrow();
  });

  it('corre antes del módulo de la app', () => {
    expect(html.indexOf('<script data-tema>')).toBeLessThan(
      html.indexOf('src="/src/main.jsx"'),
    );
  });
});
