import { useAuth } from '@/app/providers/index.js';

import { AccessModeCard } from '@/features/administracion/index.js';
import { USER_ROLE } from '@/features/users/types/authTypes.js';

import { INDIVIDUAL_PERMISSIONS_PATH } from './roleRoutes.js';

/*
 * Ajuste exclusivo de COORDINADOR_PSI (RF-04). Vive en app/router porque
 * compone dos features, que no se importan entre sí.
 */
export function CoordinatorAccessSettings() {
  const { role } = useAuth();

  if (role !== USER_ROLE.COORDINADOR_PSI) return null;

  return <AccessModeCard permissionsPath={INDIVIDUAL_PERMISSIONS_PATH} />;
}
