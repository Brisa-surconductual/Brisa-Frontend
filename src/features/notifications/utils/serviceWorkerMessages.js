// Escucha los mensajes que public/push-sw.js envía a la ventana.
// Devuelve la función para dejar de escuchar.
export function onServiceWorkerMessage(win, handler) {
  const container = win?.navigator?.serviceWorker;

  if (!container?.addEventListener) return () => {};

  const listener = (event) => {
    if (event?.data && typeof event.data.type === 'string') handler(event.data);
  };

  container.addEventListener('message', listener);

  return () => container.removeEventListener('message', listener);
}
