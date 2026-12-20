import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { SESSION_END_REASON } from '@/app/config/sessionConfig.js';
import { useAuth } from '@/app/providers/index.js';

import { getHomePathForRole, LOGIN_PATH } from './roleRoutes.js';

export function RequireAuth({ allowedRoles }) {
  const { isAuthenticated, role, isLoading, sessionEndReason } = useAuth();
  const { pathname, search } = useLocation();

  if (isLoading) {
    // Aún verificando si hay sesión válida (cookie).
    // Evita redirigir de más mientras se resuelve.
    return null;
  }

  if (!isAuthenticated) {
    // Se recuerda el destino para volver tras iniciar sesión. Si la sesión se
    // cerró sola (inactividad o vencimiento), solo el de una notificación; si la
    // persona la cerró a propósito, ninguno.
    const remembersDestination =
      !sessionEndReason ||
      (sessionEndReason !== SESSION_END_REASON.MANUAL &&
        new URLSearchParams(search).has('notificacion'));
    const state = remembersDestination
      ? { from: { pathname, search } }
      : undefined;

    return <Navigate to={LOGIN_PATH} replace state={state} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={getHomePathForRole(role)} replace />;
  }

  return <Outlet />;
}