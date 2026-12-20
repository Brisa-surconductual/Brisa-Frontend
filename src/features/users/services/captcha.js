const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const LOAD_TIMEOUT_MS = 10_000;

// Cargas en curso por ventana: varios widgets comparten un solo script.
const pending = new WeakMap();

export function loadTurnstile({ win = window, doc = document } = {}) {
  if (win.turnstile) return Promise.resolve(win.turnstile);
  if (pending.has(win)) return pending.get(win);

  const loading = new Promise((resolve, reject) => {
    const script = doc.createElement('script');
    let timer;

    const fail = () => {
      clearTimeout(timer);
      pending.delete(win);
      script.remove();
      reject(new Error('No se pudo cargar la verificación.'));
    };

    script.src = SCRIPT_URL;
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (!win.turnstile) return fail();
      clearTimeout(timer);
      resolve(win.turnstile);
    };
    timer = setTimeout(fail, LOAD_TIMEOUT_MS);
    doc.head.appendChild(script);
  });

  pending.set(win, loading);
  return loading;
}

/*
 * Monta el widget en el contenedor y devuelve la función que lo retira.
 * El token es de un solo uso: para pedir otro se desmonta y se vuelve a montar.
 */
export function mountCaptcha({
  container,
  siteKey,
  onToken,
  onStatus,
  load = loadTurnstile,
}) {
  let cancelled = false;
  let api;
  let widgetId;

  onStatus('loading');
  load()
    .then((loaded) => {
      if (cancelled) return;
      api = loaded;
      widgetId = api.render(container, {
        sitekey: siteKey,
        language: 'es',
        size: 'flexible',
        callback: (token) => {
          onStatus('ready');
          onToken(token);
        },
        'expired-callback': () => onToken(''),
        'timeout-callback': () => onToken(''),
        'error-callback': () => {
          onToken('');
          onStatus('error');
          return true;
        },
      });
      onStatus('ready');
    })
    .catch(() => {
      if (!cancelled) onStatus('blocked');
    });

  return () => {
    cancelled = true;
    if (widgetId !== undefined) api.remove(widgetId);
  };
}
