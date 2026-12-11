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