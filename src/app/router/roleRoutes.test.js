import { describe, expect, it } from 'vitest';

import {
  getRoleLabel,
  USER_ROLE,
} from '@/features/users/types/authTypes.js';

import {
  getHomePathForRole,
  getReturnPath,
  LOGIN_PATH,
} from './roleRoutes.js';

describe('getHomePathForRole', () => {
  it.each([
    [USER_ROLE.ESTUDIANTE, '/app/estudiante'],
    [USER_ROLE.ADMINISTRATIVO, '/app/administrativo'],
    [USER_ROLE.COORDINADOR_PSI, '/app/administrativo'],
  ])('%s va a %s', (role, path) => {
    expect(getHomePathForRole(role)).toBe(path);
  });

  it.each([['OTRO'], [null], [undefined]])(
    'un rol desconocido (%s) va al login',
    (role) => {
      expect(getHomePathForRole(role)).toBe(LOGIN_PATH);
    },
  );
});

describe('getReturnPath (volver al destino tras iniciar sesión)', () => {
  const from = (pathname, search = '') => ({ pathname, search });

  it.each([
    [
      USER_ROLE.ADMINISTRATIVO,
      from('/app/administrativo/cohortes', '?notificacion=n-1'),
      '/app/administrativo/cohortes?notificacion=n-1',
    ],
    [
      USER_ROLE.COORDINADOR_PSI,
      from('/app/administrativo/cohortes'),
      '/app/administrativo/cohortes',
    ],
    [USER_ROLE.ESTUDIANTE, from('/app/estudiante'), '/app/estudiante'],
  ])('%s vuelve a una ruta de su área', (role, origin, path) => {
    expect(getReturnPath(origin, role)).toBe(path);
  });

  it.each([
    ['de otro rol', from('/app/administrativo/cohortes')],
    ['fuera de la app', from('/registro/cuenta')],
    ['URL absoluta', from('https://evil.example/app/estudiante')],
    ['relativa al protocolo', from('//evil.example/app/estudiante')],
    ['con barra invertida', from('/\\evil.example')],
    ['que sale del área con ..', from('/app/estudiante/../administrativo')],
    ['que sale del área codificada', from('/app/estudiante/%2e%2e/administrativo')],
    ['con prefijo parecido', from('/app/estudiante-falso')],
    ['sin pathname', { search: '?a=1' }],
    ['ausente', undefined],
  ])('descarta una ruta %s', (_caso, origin) => {
    expect(getReturnPath(origin, USER_ROLE.ESTUDIANTE)).toBeNull();
  });

  it('un rol desconocido no vuelve a ninguna parte', () => {
    expect(getReturnPath(from('/login'), 'OTRO')).toBeNull();
  });
});

describe('getRoleLabel', () => {
  it('el coordinador tiene etiqueta y un rol desconocido, vacía', () => {
    expect(getRoleLabel(USER_ROLE.COORDINADOR_PSI)).toBe(
      'Coordinación de psicología',
    );
    expect(getRoleLabel('OTRO')).toBe('');
  });
});
