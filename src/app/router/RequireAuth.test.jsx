import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Navigate, Outlet } from 'react-router-dom';

import { USER_ROLE } from '@/features/users/types/authTypes.js';

import { RequireAuth } from './RequireAuth.jsx';

let authState;
let location;

vi.mock('@/app/providers/index.js', () => ({
  useAuth: () => authState,
}));
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal()),
  useLocation: () => location,
}));

const ADMIN_ONLY = Object.freeze([USER_ROLE.ADMINISTRATIVO]);
const ADMIN_AREA = Object.freeze([
  USER_ROLE.ADMINISTRATIVO,
  USER_ROLE.COORDINADOR_PSI,
]);
const STUDENT_ONLY = Object.freeze([USER_ROLE.ESTUDIANTE]);

/*
 * RequireAuth solo lee el contexto: se invoca directamente y se
 * inspecciona el elemento que devuelve (Navigate u Outlet).
 */
function decide(allowedRoles) {
  return RequireAuth({ allowedRoles });
}

describe('Guarda de acceso por rol', () => {
  beforeEach(() => {
    authState = { isLoading: false, isAuthenticated: false, role: null };
    location = {
      pathname: '/app/administrativo/cohortes',
      search: '?notificacion=n-1',
    };
  });

  it('sin sesión redirige al login', () => {
    const element = decide(ADMIN_ONLY);

    expect(element.type).toBe(Navigate);
    expect(element.props).toMatchObject({ to: '/login', replace: true });
  });

  it.each([null, 'INACTIVITY', 'EXPIRED'])(
    'recuerda el origen con su query para volver tras el login (%s)',
    (sessionEndReason) => {
      authState.sessionEndReason = sessionEndReason;

      expect(decide(ADMIN_ONLY).props.state).toEqual({
        from: {
          pathname: '/app/administrativo/cohortes',
          search: '?notificacion=n-1',
        },
      });
    },
  );

  it.each(['INACTIVITY', 'EXPIRED'])(
    'tras un cierre por %s no recuerda una pantalla que no viene de un aviso',
    (sessionEndReason) => {
      authState.sessionEndReason = sessionEndReason;
      location = { pathname: '/app/administrativo/auditoria', search: '' };

      expect(decide(ADMIN_ONLY).props.state).toBeUndefined();
    },
  );

  it('sin motivo de cierre recuerda cualquier ruta', () => {
    authState.sessionEndReason = null;
    location = { pathname: '/app/administrativo/auditoria', search: '' };

    expect(decide(ADMIN_ONLY).props.state).toEqual({ from: location });
  });

  it('tras cerrar sesión a propósito no recuerda el origen', () => {
    authState.sessionEndReason = 'MANUAL';

    expect(decide(ADMIN_ONLY).props.state).toBeUndefined();
  });

  it('un estudiante que entra a una ruta administrativa vuelve a su inicio', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.ESTUDIANTE,
    };

    const element = decide(ADMIN_ONLY);

    expect(element.type).toBe(Navigate);
    expect(element.props.to).toBe('/app/estudiante');
  });

  it('un administrativo accede a la ruta administrativa', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.ADMINISTRATIVO,
    };

    expect(decide(ADMIN_ONLY).type).toBe(Outlet);
  });

  it('un coordinador de psicología accede al área administrativa', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.COORDINADOR_PSI,
    };

    expect(decide(ADMIN_AREA).type).toBe(Outlet);
  });

  it('un coordinador en una ruta de estudiante vuelve a su inicio administrativo', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.COORDINADOR_PSI,
    };

    const element = decide(STUDENT_ONLY);

    expect(element.type).toBe(Navigate);
    expect(element.props.to).toBe('/app/administrativo');
  });

  it('un administrativo en una ruta de estudiante vuelve a su inicio administrativo', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.ADMINISTRATIVO,
    };

    const element = decide(STUDENT_ONLY);

    expect(element.type).toBe(Navigate);
    expect(element.props.to).toBe('/app/administrativo');
  });

  it('un estudiante sigue sin acceder al área administrativa', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.ESTUDIANTE,
    };

    const element = decide(ADMIN_AREA);

    expect(element.type).toBe(Navigate);
    expect(element.props.to).toBe('/app/estudiante');
  });

  it('mientras se verifica la sesión al recargar no muestra la página', () => {
    authState = { isLoading: true, isAuthenticated: false, role: null };

    expect(decide(ADMIN_ONLY)).toBeNull();
  });

  it('sin roles exigidos basta con la sesión', () => {
    authState = {
      isLoading: false,
      isAuthenticated: true,
      role: USER_ROLE.ESTUDIANTE,
    };

    expect(decide(undefined).type).toBe(Outlet);
  });
});
