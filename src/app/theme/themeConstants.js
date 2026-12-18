// Tema de la interfaz (RF-163). La preferencia vive solo en el dispositivo.
// El script en línea de index.html repite clave, valores y colores (un
// script clásico no puede importar); themeBootScript.test.js lo verifica.
export const THEME_STORAGE_KEY = 'brisa.tema';

export const PREFERENCIA_TEMA = Object.freeze({
  CLARO: 'CLARO',
  OSCURO: 'OSCURO',
  SISTEMA: 'SISTEMA',
});

export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

// Copia de tokens.css: <meta name="theme-color"> no lee variables CSS.
// CLARO = marca; OSCURO = --surface-card de [data-theme="dark"], el fondo
// de la franja superior. Si cambia el token, cambia aquí y en index.html.
export const THEME_COLOR = Object.freeze({
  CLARO: '#11534C',
  OSCURO: '#1e1c17',
});
