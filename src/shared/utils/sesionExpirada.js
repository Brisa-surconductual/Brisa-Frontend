// Evento global de «sesión expirada» (R8). Aún no lo emite nadie: lo
// conectan el interceptor de apiClient (#548) y el handler de app (#547).
const eventos = new EventTarget();
const SESION_EXPIRADA = 'sesion-expirada';

export const emitirSesionExpirada = () =>
  eventos.dispatchEvent(new Event(SESION_EXPIRADA));

// Devuelve la desuscripción. Registrar dos veces la misma función no la
// duplica (EventTarget ignora el listener repetido).
export function suscribirSesionExpirada(alExpirar) {
  eventos.addEventListener(SESION_EXPIRADA, alExpirar);
  return () => eventos.removeEventListener(SESION_EXPIRADA, alExpirar);
}

// Un 401 en estas rutas no es una sesión expirada: el login rechaza
// credenciales, los flujos de actividad y cierre ya tratan su 401, y
// `sesion/actual` responde 401 al abrir la app sin sesión.
const RUTAS_EXCLUIDAS = [
  '/usuarios/iniciar-sesion',
  '/usuarios/sesion/actual',
  '/usuarios/sesion/actividad',
  '/usuarios/cerrar-sesion',
];

// Recibe el error de axios sin normalizar (el que ve el interceptor).
export function debeEmitirSesionExpirada(error) {
  if (error?.response?.status !== 401) return false;

  const ruta = (error.config?.url ?? '').split('?')[0];
  return !RUTAS_EXCLUIDAS.some((excluida) => ruta.endsWith(excluida));
}
