import { useState } from 'react';

/*
 * Estado del captcha de un formulario. Sin site key no se muestra el widget
 * ni se exige token: decide el backend (CAPTCHA_ACTIVO).
 * `version` se usa como `key` del widget para obtener un token nuevo.
 */
export function useCaptcha(
  siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '',
) {
  const [{ token, version }, setState] = useState({ token: '', version: 0 });
  const enabled = siteKey.trim() !== '';

  function setToken(next) {
    setState((current) => ({ ...current, token: next }));
  }

  function reset() {
    setState((current) => ({ token: '', version: current.version + 1 }));
  }

  return {
    siteKey: siteKey.trim(),
    enabled,
    token,
    version,
    ready: !enabled || token !== '',
    setToken,
    reset,
  };
}
