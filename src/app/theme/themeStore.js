// Estado del tema (RF-163), con el patrón de serviceWorkerUpdateStore.
// Recibe `window` en start() para probarse sin navegador y para no tocarlo
// al importarse.
import {
  aplicarTema,
  guardarPreferencia,
  leerPreferencia,
  resolverTema,
} from './theme.js';
import { DARK_SCHEME_QUERY, PREFERENCIA_TEMA } from './themeConstants.js';

export function createThemeStore() {
  let state = Object.freeze({
    preferencia: PREFERENCIA_TEMA.SISTEMA,
    tema: PREFERENCIA_TEMA.CLARO,
    errorGuardado: false,
  });
  let win = null;
  let media = null;
  let stop = null;
  const listeners = new Set();

  function publicar(preferencia, errorGuardado) {
    const tema = resolverTema(preferencia, media?.matches);

    aplicarTema(tema, {
      root: win.document.documentElement,
      meta: win.document.querySelector('meta[name="theme-color"]'),
    });

    state = Object.freeze({ preferencia, tema, errorGuardado });
    listeners.forEach((listener) => listener());
  }

  function alCambiarElSistema() {
    if (state.preferencia === PREFERENCIA_TEMA.SISTEMA) {
      publicar(state.preferencia, state.errorGuardado);
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },

    getSnapshot() {
      return state;
    },

    // Una sola vez por app: llamarlo de nuevo no duplica el listener.
    start(ventana) {
      if (stop) return stop;

      win = ventana;
      media = ventana.matchMedia?.(DARK_SCHEME_QUERY) ?? null;
      media?.addEventListener?.('change', alCambiarElSistema);
      publicar(leerPreferencia(ventana), false);

      stop = () => {
        media?.removeEventListener?.('change', alCambiarElSistema);
        stop = null;
      };

      return stop;
    },

    // Si no se puede guardar, el tema se aplica igual en esta sesión.
    setPreferencia(preferencia) {
      if (!win) return;

      publicar(preferencia, !guardarPreferencia(win, preferencia));
    },
  };
}

export const themeStore = createThemeStore();
