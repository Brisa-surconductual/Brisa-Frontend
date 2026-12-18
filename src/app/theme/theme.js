import {
  PREFERENCIA_TEMA,
  THEME_COLOR,
  THEME_STORAGE_KEY,
} from './themeConstants.js';

const { CLARO, OSCURO, SISTEMA } = PREFERENCIA_TEMA;

// `win` se recibe entero porque leer `win.localStorage` también puede lanzar.
export function leerPreferencia(win) {
  try {
    const valor = win.localStorage.getItem(THEME_STORAGE_KEY);

    return Object.values(PREFERENCIA_TEMA).includes(valor) ? valor : SISTEMA;
  } catch {
    return SISTEMA;
  }
}

export function guardarPreferencia(win, preferencia) {
  try {
    win.localStorage.setItem(THEME_STORAGE_KEY, preferencia);

    return true;
  } catch {
    return false;
  }
}

export function resolverTema(preferencia, sistemaOscuro) {
  if (preferencia === CLARO || preferencia === OSCURO) return preferencia;

  return sistemaOscuro ? OSCURO : CLARO;
}

export function aplicarTema(tema, { root, meta }) {
  const esOscuro = tema === OSCURO;

  root.setAttribute('data-theme', esOscuro ? 'dark' : 'light');
  root.style.colorScheme = esOscuro ? 'dark' : 'light';
  meta?.setAttribute('content', THEME_COLOR[tema]);
}
