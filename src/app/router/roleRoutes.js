import { USER_ROLE } from '@/features/users/types/authTypes.js';

export const LOGIN_PATH = '/login';
export const INDIVIDUAL_PERMISSIONS_PATH =
  '/app/administrativo/permisos-individuales';

const ROLE_HOME_PATH = Object.freeze({
  [USER_ROLE.ESTUDIANTE]: '/app/estudiante',
  [USER_ROLE.ADMINISTRATIVO]: '/app/administrativo',
  // Misma área que ADMINISTRATIVO (FE-336b): el backend acepta a ambos roles.
  [USER_ROLE.COORDINADOR_PSI]: '/app/administrativo',
});

export function getHomePathForRole(role) {
  return ROLE_HOME_PATH[role] ?? LOGIN_PATH;
}

// Origen ficticio: solo sirve para normalizar la ruta como lo haría el navegador.
const BASE_URL = 'https://brisa.invalid';

/*
 * Ruta a la que se vuelve después de iniciar sesión. Solo una ruta interna,
 * ya normalizada y del área del rol; cualquier otra cosa devuelve null
 * (evita redirecciones abiertas).
 */
export function getReturnPath(from, role) {
  const home = ROLE_HOME_PATH[role];
  const pathname = from?.pathname;

  if (!home || typeof pathname !== 'string') return null;
  if (new URL(pathname, BASE_URL).pathname !== pathname) return null;
  if (pathname !== home && !pathname.startsWith(`${home}/`)) return null;

  return `${pathname}${from.search ?? ''}`;
}