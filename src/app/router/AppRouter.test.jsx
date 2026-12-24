import { describe, expect, it } from 'vitest';
import { createRoutesFromChildren, matchRoutes, Routes } from 'react-router-dom';

import {
  AssignedScheduleSummary,
  CreateTemporalUnitPage,
  CurrentContentAccessCard,
  ScheduleManagementPage,
  SchedulePanelPage,
  UnitHistoryPage,
} from '@/features/cronograma/index.js';
import {
  AuditLogPage,
  CohortDetailPage,
  CohortFormPage,
  CohortListPage,
  ParticipantTrackingPage,
  ParticipantTrackingProfilePage,
  CohortAggregatePage,
  CohortNarrativePage,
  CohortNotificationsPage,
  CohortDashboard,
  CohortEvolutionPage,
  ParticipantSessionsPage,
  SessionTraceabilityPage,
  ParticipantDiaryPage,
  IndividualPermissionsPage,
  ThresholdSettingsPage,
} from '@/features/administracion/index.js';
import {
  AchievementsPage,
  ConsumptionFrequencyPage,
  IndicatorHistoryPage,
  ProgressSummaryPage,
} from '@/features/seguimiento/index.js';
import { USER_ROLE } from '@/features/users/types/authTypes.js';
import { DASHBOARD_SHORTCUTS } from '@/features/users/pages/PsychologyHomePage/data/psychologyStats.js';

import { AdminLayout } from '../layouts/AdminLayout/index.js';
import {
  ADMIN_NAV_ITEMS,
  ADMIN_SECTION,
  getActiveAdminSection,
} from '../layouts/AdminLayout/adminNavigation.js';
import { ProtectedLayout } from '../layouts/ProtectedLayout/index.js';
import { StudentLayout } from '../layouts/StudentLayout/index.js';
import {
  STUDENT_NAV_ITEMS,
  STUDENT_SECTION,
  getActiveStudentSection,
} from '../layouts/StudentLayout/studentNavigation.js';
import { NotificationNavigationListener } from '../pwa/NotificationNavigationListener.jsx';
import { AppRouter } from './AppRouter.jsx';
import { RequireAuth } from './RequireAuth.jsx';

/*
 * AppRouter no usa hooks: se invoca para obtener el árbol
 * <BrowserRouter><Routes>…</Routes></BrowserRouter> y se evalúa
 * con el mismo `matchRoutes` que usa React Router al navegar.
 */
const ROUTES = createRoutesFromChildren(
  AppRouter()
    .props.children.find(({ type }) => type === Routes).props.children,
);

function match(pathname) {
  return matchRoutes(ROUTES, pathname);
}

it('RF-09 permite abrir la historia de una unidad por su ruta administrativa', () => {
  const leaf = match('/app/administrativo/cronograma/s-1/unidades/u-1/historia').at(-1);
  expect(leaf.route.element.type).toBe(UnitHistoryPage);
  expect(leaf.params).toMatchObject({ scheduleId: 's-1', unitId: 'u-1' });
  expect(getActiveAdminSection('/app/administrativo/cronograma/s-1/unidades/u-1/historia')).toBe(
    getActiveAdminSection('/app/administrativo/cronograma'),
  );
});

function guardRoles(matches) {
  return matches
    .map(({ route }) => route.element)
    .filter((element) => element?.type === RequireAuth)
    .map((element) => element.props.allowedRoles ?? null);
}

function hasProtectedLayout(matches) {
  return matches.some(
    ({ route }) => route.element?.type === ProtectedLayout,
  );
}

function leafPaths(routes, parent = '') {
  return routes.flatMap((route) => {
    const own = route.path ?? '';
    const full = own.startsWith('/')
      ? own
      : [parent, own].filter(Boolean).join('/').replace('//', '/');

    if (route.children?.length) return leafPaths(route.children, full);

    return [route.index ? `${full} (index)` : full];
  });
}

const ADMIN_PATHS = Object.freeze([
  '/app/administrativo',
  '/app/administrativo/cronograma',
  '/app/administrativo/cronograma/crear',
  '/app/administrativo/cronograma/nueva',
  '/app/administrativo/cronograma/pausas',
  '/app/administrativo/cronograma/pausas/nueva',
  '/app/administrativo/cronograma/progreso',
  '/app/administrativo/cronograma/progreso/u-1/informacion-temporal',
  '/app/administrativo/cronograma/contenidos',
  '/app/administrativo/cronograma/contenidos/nuevo',
  '/app/administrativo/cronograma/contenidos/c-1/editar',
  '/app/administrativo/cronograma/contenidos/c-1/recursos',
  '/app/administrativo/cronograma/s-1/unidades/u-1/contenido',
  '/app/administrativo/cronograma/s-1/unidades/u-1/historia',
  '/app/administrativo/cronograma/s-1/unidades/u-1',
  '/app/administrativo/cronograma/s-1/panel',
  '/app/administrativo/cronograma/s-1/crear-unidad',
  '/app/administrativo/cohortes',
  '/app/administrativo/cohortes/nueva',
  '/app/administrativo/cohortes/co-1',
  '/app/administrativo/cohortes/co-1/editar',
  '/app/administrativo/cohortes/co-1/seguimiento',
  '/app/administrativo/cohortes/co-1/seguimiento/P-7F3A91C2',
  '/app/administrativo/cohortes/co-1/vista-agregada',
  '/app/administrativo/cohortes/co-1/vista-narrativa',
  '/app/administrativo/cohortes/co-1/vista-notificaciones',
  '/app/administrativo/cohortes/co-1/evolucion',
  '/app/administrativo/cohortes/co-1/alertas/pendientes',
  '/app/administrativo/auditoria',
  // RF-119: historial de cambios de la historia y de Brisa.
  '/app/administrativo/participantes/:codigoParticipante/historial-narrativo',
  '/app/administrativo/narrativa/brisa',
  '/app/administrativo/chat/modalidad',
  '/app/administrativo/chat/grupal',
  '/app/administrativo/chat/grupal/f-1',
  '/app/administrativo/chat/arboles',
  '/app/administrativo/chat/variables',
  '/app/administrativo/chat/sos',
  '/app/administrativo/chat/sos/f-1',
  '/app/administrativo/chat/participantes/P-1A2B3C4D/sesiones',
  '/app/administrativo/chat/participantes/P-1A2B3C4D/sesiones/00000000-0000-4000-8000-000000000001/trazabilidad',
  '/app/administrativo/participantes/P-1A2B3C4D/diario',
  '/app/administrativo/configuracion/umbrales',
]);

describe('Rutas administrativas protegidas', () => {
  it.each(ADMIN_PATHS)(
    '%s exige sesión, rol del área administrativa y control de inactividad',
    (pathname) => {
      const matches = match(pathname);

      expect(guardRoles(matches)).toEqual([
        null,
        [USER_ROLE.ADMINISTRATIVO, USER_ROLE.COORDINADOR_PSI],
      ]);
      expect(guardRoles(matches)[1]).not.toContain(USER_ROLE.ESTUDIANTE);
      expect(hasProtectedLayout(matches)).toBe(true);
    },
  );

  it('el inicio del estudiante recibe de la ruta las piezas de cronograma, con el contenido en variante compacta', () => {
    const { scheduleSummary, currentContent } = match('/app/estudiante').at(-1).route.element.props;

    expect(scheduleSummary.type).toBe(AssignedScheduleSummary);
    expect(currentContent.type).toBe(CurrentContentAccessCard);
    expect(currentContent.props.variant).toBe('compact');
  });

  it('el panel conserva la ruta, la página y el parámetro idSchedule', () => {
    const leaf = match('/app/administrativo/cronograma/abc-123/panel').at(-1);

    expect(leaf.route.element.type).toBe(SchedulePanelPage);
    expect(leaf.params).toEqual({ idSchedule: 'abc-123' });
  });

  it('crear unidad conserva la ruta, la página y el parámetro idSchedule', () => {
    const leaf = match(
      '/app/administrativo/cronograma/abc-123/crear-unidad',
    ).at(-1);

    expect(leaf.route.element.type).toBe(CreateTemporalUnitPage);
    expect(leaf.params).toEqual({ idSchedule: 'abc-123' });
  });

  it('el detalle de unidad conserva scheduleId y unitId', () =>
    expect(
      match('/app/administrativo/cronograma/s-1/unidades/u-1').at(-1).params,
    ).toEqual({ scheduleId: 's-1', unitId: 'u-1' }));

  it('el listado de cronogramas se declara una sola vez', () => {
    const declarations = leafPaths(ROUTES).filter(
      (path) => path === '/app/administrativo/cronograma',
    );

    expect(declarations).toHaveLength(1);
    expect(
      match('/app/administrativo/cronograma').at(-1).route.element.type,
    ).toBe(ScheduleManagementPage);
  });

  it('RF-38: las sesiones y la trazabilidad montan su página con código A7 e id de sesión', () => {
    const sessions = match('/app/administrativo/chat/participantes/P-1A2B3C4D/sesiones').at(-1);
    const trace = match(
      '/app/administrativo/chat/participantes/P-1A2B3C4D/sesiones/00000000-0000-4000-8000-000000000001/trazabilidad',
    ).at(-1);

    expect(sessions.route.element.type).toBe(ParticipantSessionsPage);
    expect(sessions.params).toEqual({ codigoParticipante: 'P-1A2B3C4D' });
    expect(trace.route.element.type).toBe(SessionTraceabilityPage);
    expect(trace.params).toEqual({
      codigoParticipante: 'P-1A2B3C4D',
      idSesion: '00000000-0000-4000-8000-000000000001',
    });
  });

  it('RF-04: los permisos individuales son exclusivos de la coordinación y quedan en Ajustes', () => {
    const path = '/app/administrativo/permisos-individuales';
    const matches = match(path);

    expect(matches.at(-1).route.element.type).toBe(IndividualPermissionsPage);
    expect(guardRoles(matches).at(-1)).toEqual([USER_ROLE.COORDINADOR_PSI]);
    expect(hasProtectedLayout(matches)).toBe(true);
    expect(getActiveAdminSection(path)).toBe(ADMIN_SECTION.AJUSTES);
  });

  it('RF-48 y RF-52: el diario del participante monta su página con el código A7, para ambos roles del área y sin el estudiante', () => {
    const path = '/app/administrativo/participantes/P-1A2B3C4D/diario';
    const matches = match(path);
    const leaf = matches.at(-1);

    expect(leaf.route.element.type).toBe(ParticipantDiaryPage);
    expect(leaf.params).toEqual({ codigoParticipante: 'P-1A2B3C4D' });
    expect(guardRoles(matches)[1]).toEqual([USER_ROLE.ADMINISTRATIVO, USER_ROLE.COORDINADOR_PSI]);
    expect(guardRoles(matches)[1]).not.toContain(USER_ROLE.ESTUDIANTE);
    expect(leafPaths(ROUTES).filter((route) => route.endsWith('/diario') && route.includes('administrativo'))).toEqual([
      '/app/administrativo/participantes/:codigoParticipante/diario',
    ]);
    // Ninguna ruta del estudiante monta la consulta administrativa.
    expect(match('/app/estudiante/diario').at(-1).route.element.type).not.toBe(ParticipantDiaryPage);
  });

  it('RF-79 y RF-136: los parámetros de seguimiento se declaran una vez, para ambos roles del área, en la sección Parámetros', () => {
    const path = '/app/administrativo/configuracion/umbrales';
    const matches = match(path);

    expect(leafPaths(ROUTES).filter((route) => route === path)).toHaveLength(1);
    expect(matches.at(-1).route.element.type).toBe(ThresholdSettingsPage);
    expect(matches.some(({ route }) => route.element?.type === AdminLayout)).toBe(true);
    expect(guardRoles(matches)).toEqual([null, [USER_ROLE.ADMINISTRATIVO, USER_ROLE.COORDINADOR_PSI]]);
    expect(guardRoles(matches)[1]).not.toContain(USER_ROLE.ESTUDIANTE);
    expect(hasProtectedLayout(matches)).toBe(true);
    expect(getActiveAdminSection(path)).toBe(ADMIN_SECTION.PARAMETROS);
    // Ninguna ruta del estudiante monta la configuración.
    expect(leafPaths(ROUTES).filter((route) => route.startsWith('/app/estudiante') && route.includes('umbrales'))).toEqual([]);
  });

  it('el listado de cohortes (M08) se declara una sola vez y monta su página', () => {
    const declarations = leafPaths(ROUTES).filter(
      (path) => path === '/app/administrativo/cohortes',
    );

    expect(declarations).toHaveLength(1);
    expect(
      match('/app/administrativo/cohortes').at(-1).route.element.type,
    ).toBe(CohortListPage);
  });

  it('crear y editar cohortes montan el formulario en su modo, con idCohorte', () => {
    const create = match('/app/administrativo/cohortes/nueva').at(-1);
    const edit = match('/app/administrativo/cohortes/demo-temporal-1/editar').at(-1);

    expect(create.route.element.type).toBe(CohortFormPage);
    expect(create.route.element.props.mode).toBeUndefined();
    expect(edit.route.element.type).toBe(CohortFormPage);
    expect(edit.route.element.props.mode).toBe('edit');
    expect(edit.params).toEqual({ idCohorte: 'demo-temporal-1' });
  });

  it('el detalle de cohorte (RF-125) monta su página con idCohorte, sin capturar «nueva»', () => {
    const detail = match('/app/administrativo/cohortes/demo-temporal-1').at(-1);

    expect(detail.route.element.type).toBe(CohortDetailPage);
    expect(detail.params).toEqual({ idCohorte: 'demo-temporal-1' });
    expect(match('/app/administrativo/cohortes/nueva').at(-1).route.element.type).toBe(CohortFormPage);
    expect(
      match('/app/administrativo/cohortes/demo-temporal-1/editar').at(-1).route.element.type,
    ).toBe(CohortFormPage);
  });

  it('el seguimiento por cohorte (RF-142) monta su página con idCohorte y mantiene Cohortes activa', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/seguimiento').at(-1);

    expect(leaf.route.element.type).toBe(ParticipantTrackingPage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/seguimiento')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).not.toContain('Seguimiento');
  });

  it('la vista agregada conductual (RF-132) monta su página con idCohorte y mantiene Cohortes activa, sin menú propio', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/vista-agregada').at(-1);

    expect(leaf.route.element.type).toBe(CohortAggregatePage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/vista-agregada')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).not.toContain('Vista agregada');
    expect(match('/app/administrativo/cohortes/demo-cohorte-b/seguimiento').at(-1).route.element.type).toBe(
      ParticipantTrackingPage,
    );
  });

  it('la vista narrativa agregada (RF-133) monta su página con idCohorte y mantiene Cohortes activa, sin menú propio ni alterar RF-132', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/vista-narrativa').at(-1);

    expect(leaf.route.element.type).toBe(CohortNarrativePage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/vista-narrativa')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).not.toContain('Progresión narrativa');
    expect(match('/app/administrativo/cohortes/demo-cohorte-b/vista-agregada').at(-1).route.element.type).toBe(
      CohortAggregatePage,
    );
  });

  it('la vista de efectividad de notificaciones (RF-134) monta su página con idCohorte y mantiene Cohortes activa, sin menú propio ni alterar RF-132 ni RF-133', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/vista-notificaciones').at(-1);

    expect(leaf.route.element.type).toBe(CohortNotificationsPage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/vista-notificaciones')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    // «Notificaciones» del menú es el contenido (RF-138), no esta vista.
    expect(
      ADMIN_NAV_ITEMS.map(({ to }) => to.pathname).filter((pathname) =>
        pathname.includes('vista-notificaciones'),
      ),
    ).toEqual([]);
    expect(match('/app/administrativo/cohortes/demo-cohorte-b/vista-agregada').at(-1).route.element.type).toBe(
      CohortAggregatePage,
    );
    expect(match('/app/administrativo/cohortes/demo-cohorte-b/vista-narrativa').at(-1).route.element.type).toBe(
      CohortNarrativePage,
    );
  });

  it('el Dashboard monta el panel de la cohorte activa (RF-140) en la pantalla de aterrizaje, sin ruta ni menú nuevos', () => {
    const leaf = match('/app/administrativo').at(-1);

    expect(leaf.route.element.props.cohortDashboard.type).toBe(CohortDashboard);
    expect(getActiveAdminSection('/app/administrativo')).toBe(ADMIN_SECTION.DASHBOARD);
    expect(ADMIN_NAV_ITEMS.filter(({ label }) => label === 'Dashboard')).toHaveLength(1);
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).not.toContain('Panel principal');
  });

  it('la evolución temporal (RF-141) monta su página con idCohorte, mantiene Cohortes activa y no añade menú', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/evolucion').at(-1);

    expect(leaf.route.element.type).toBe(CohortEvolutionPage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/evolucion')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).not.toContain('Evolución temporal');
  });

  it('la ficha individual (RF-128) monta su página con idCohorte y el código del participante, y mantiene Cohortes activa', () => {
    const leaf = match('/app/administrativo/cohortes/demo-cohorte-b/seguimiento/P-7F3A91C2').at(-1);

    expect(leaf.route.element.type).toBe(ParticipantTrackingProfilePage);
    expect(leaf.params).toEqual({ idCohorte: 'demo-cohorte-b', codigoParticipante: 'P-7F3A91C2' });
    expect(getActiveAdminSection('/app/administrativo/cohortes/demo-cohorte-b/seguimiento/P-7F3A91C2')).toBe(
      ADMIN_SECTION.COHORTES,
    );
    expect(match('/app/administrativo/cohortes/demo-cohorte-b/seguimiento').at(-1).route.element.type).toBe(
      ParticipantTrackingPage,
    );
  });

  it('la auditoría (RF-123) se declara una sola vez y monta su página', () => {
    const declarations = leafPaths(ROUTES).filter(
      (path) => path === '/app/administrativo/auditoria',
    );

    expect(declarations).toHaveLength(1);
    expect(match('/app/administrativo/auditoria').at(-1).route.element.type).toBe(AuditLogPage);
  });

  it('ninguna ruta se declara dos veces', () => {
    const paths = leafPaths(ROUTES);

    expect(new Set(paths).size).toBe(paths.length);
  });

  it('ninguna ruta /app queda fuera de ProtectedLayout', () => {
    const appPaths = leafPaths(ROUTES).filter((path) =>
      path.startsWith('/app/'),
    );

    for (const path of appPaths) {
      expect(hasProtectedLayout(match(path)), path).toBe(true);
    }
  });
});

describe('Layout administrativo en el router', () => {
  function layoutChain(pathname) {
    return match(pathname)
      .map(({ route }) => route.element?.type)
      .filter((type) =>
        [ProtectedLayout, RequireAuth, AdminLayout].includes(type),
      );
  }

  it.each(ADMIN_PATHS)(
    '%s: sesión → ProtectedLayout → rol → AdminLayout',
    (pathname) =>
      expect(layoutChain(pathname)).toEqual([
        RequireAuth,
        ProtectedLayout,
        RequireAuth,
        AdminLayout,
      ]),
  );

  it.each(['/app/estudiante', '/app/estudiante/cronograma/contenido-vigente', '/login', '/registro/cuenta'])(
    '%s no usa el layout administrativo',
    (pathname) => expect(layoutChain(pathname)).not.toContain(AdminLayout),
  );

  it('ProtectedLayout aparece una sola vez', () => {
    for (const pathname of ADMIN_PATHS) {
      expect(
        match(pathname).filter(
          ({ route }) => route.element?.type === ProtectedLayout,
        ),
      ).toHaveLength(1);
    }
  });

  it('cada enlace del menú lleva a una ruta administrativa existente', () => {
    for (const { to } of ADMIN_NAV_ITEMS) {
      expect(layoutChain(to.pathname), to.pathname).toContain(AdminLayout);
    }
  });

  it('cada acceso del dashboard lleva a una ruta administrativa protegida', () => {
    for (const { to } of DASHBOARD_SHORTCUTS) {
      expect(layoutChain(to), to).toEqual([
        RequireAuth,
        ProtectedLayout,
        RequireAuth,
        AdminLayout,
      ]);
      expect(match(to).at(-1).route.path, to).not.toBe('*');
    }
  });
});

describe('Toque de una notificación con la app abierta', () => {
  it('el oyente se monta una sola vez a nivel del router, también en el login', () => {
    const { children } = AppRouter().props;

    expect(
      children.filter(({ type }) => type === NotificationNavigationListener),
    ).toHaveLength(1);
    for (const layout of [AdminLayout, StudentLayout]) {
      expect(layout.toString()).not.toContain('NotificationNavigationListener');
    }
  });
});

describe('Layout del estudiante en el router', () => {
  const STUDENT_PATHS = [
    '/app/estudiante',
    '/app/estudiante/cronograma/contenido-vigente',
    // RF-43: la intervención SOS solo existe para el estudiante.
    '/app/estudiante/sos',
    // RF-73 y RF-81: «Mi progreso», entrada del módulo.
    '/app/estudiante/progreso',
    // RF-57 y RF-58: frecuencia y tendencia de consumo del estudiante.
    '/app/estudiante/progreso/frecuencia',
    // RF-72: «Mis logros» del estudiante.
    '/app/estudiante/progreso/logros',
    // RF-71 y RF-76: histórico de indicadores del estudiante.
    '/app/estudiante/progreso/historico',
    // RF-96: interruptor de notificaciones de la cuenta del estudiante.
    '/app/estudiante/notificaciones',
  ];

  function chain(pathname) {
    return match(pathname)
      .map(({ route }) => route.element?.type)
      .filter((type) =>
        [ProtectedLayout, RequireAuth, StudentLayout, AdminLayout].includes(
          type,
        ),
      );
  }

  it.each(STUDENT_PATHS)(
    '%s: sesión → ProtectedLayout → ESTUDIANTE → StudentLayout',
    (pathname) => {
      expect(chain(pathname)).toEqual([
        RequireAuth,
        ProtectedLayout,
        RequireAuth,
        StudentLayout,
      ]);
      expect(guardRoles(match(pathname))).toEqual([
        null,
        [USER_ROLE.ESTUDIANTE],
      ]);
    },
  );

  it('ninguna ruta administrativa usa el layout del estudiante', () => {
    for (const pathname of ADMIN_PATHS) {
      expect(chain(pathname)).not.toContain(StudentLayout);
    }
  });

  it('RF-43: la intervención SOS no existe en el área administrativa ni sin sesión', () => {
    expect(chain('/app/administrativo/sos')).not.toContain(StudentLayout);
    expect(match('/app/administrativo/sos').at(-1).route.path).toBe('*');
    expect(match('/sos').at(-1).route.path).toBe('*');
  });

  it('RF-73: «Mi progreso» es la entrada de Progreso, solo del estudiante', () => {
    const path = '/app/estudiante/progreso';

    expect(match(path).at(-1).route.element.type).toBe(ProgressSummaryPage);
    expect(chain('/app/administrativo/progreso')).not.toContain(StudentLayout);
    expect(match('/app/administrativo/progreso').at(-1).route.path).toBe('*');
    expect(STUDENT_NAV_ITEMS.map(({ id }) => id)).toEqual([
      STUDENT_SECTION.INICIO,
      STUDENT_SECTION.CHAT,
      STUDENT_SECTION.PROGRESO,
      STUDENT_SECTION.CONTENIDO,
    ]);
    expect(STUDENT_NAV_ITEMS.find(({ id }) => id === STUDENT_SECTION.PROGRESO).to).toBe(path);
    expect(getActiveStudentSection(path)).toBe(STUDENT_SECTION.PROGRESO);
  });

  it('RF-76: el histórico de indicadores es una subruta de Progreso, solo del estudiante', () => {
    const path = '/app/estudiante/progreso/historico';

    expect(match(path).at(-1).route.element.type).toBe(IndicatorHistoryPage);
    expect(leafPaths(ROUTES).filter((route) => route.includes('historico'))).toEqual([path]);
    expect(chain('/app/administrativo/progreso/historico')).not.toContain(StudentLayout);
    expect(match('/app/administrativo/progreso/historico').at(-1).route.path).toBe('*');
    expect(getActiveStudentSection(path)).toBe(STUDENT_SECTION.PROGRESO);
    // Subruta de Progreso: no añade un quinto destino a la navegación.
    expect(STUDENT_NAV_ITEMS).toHaveLength(4);
  });

  it('RF-57 y RF-58: la frecuencia de consumo es solo del estudiante y marca Progreso', () => {
    const path = '/app/estudiante/progreso/frecuencia';

    expect(match(path).at(-1).route.element.type).toBe(ConsumptionFrequencyPage);
    expect(leafPaths(ROUTES).filter((route) => route.includes('frecuencia'))).toEqual([path]);
    expect(chain('/app/administrativo/progreso/frecuencia')).not.toContain(StudentLayout);
    expect(getActiveStudentSection(path)).toBe(STUDENT_SECTION.PROGRESO);
  });

  it('RF-72: «Mis logros» es solo del estudiante y marca Progreso', () => {
    const path = '/app/estudiante/progreso/logros';

    expect(match(path).at(-1).route.element.type).toBe(AchievementsPage);
    expect(leafPaths(ROUTES).filter((route) => route.includes('logros'))).toEqual([path]);
    expect(chain('/app/administrativo/progreso/logros')).not.toContain(StudentLayout);
    expect(match('/app/administrativo/progreso/logros').at(-1).route.path).toBe('*');
    expect(getActiveStudentSection(path)).toBe(STUDENT_SECTION.PROGRESO);
  });

  it('cada enlace del estudiante lleva a una ruta existente con su layout', () => {
    for (const { to } of STUDENT_NAV_ITEMS) {
      expect(chain(to)).toContain(StudentLayout);
    }
  });
});

describe('Rutas sin cambios', () => {
  it.each([
    '/app/estudiante',
    '/app/estudiante/cronograma/contenido-vigente',
  ])('%s exige rol ESTUDIANTE y control de inactividad', (pathname) => {
    const matches = match(pathname);

    expect(guardRoles(matches)).toEqual([null, [USER_ROLE.ESTUDIANTE]]);
    expect(hasProtectedLayout(matches)).toBe(true);
  });

  it.each([
    '/',
    '/splash',
    '/login',
    '/recuperar',
    '/recuperar/nueva',
    '/registro/cuenta',
    '/registro/consentimiento',
    '/registro/linea-base',
    '/registro/revision',
    '/registro/reconsentimiento',
    '/registro/completado',
  ])('%s sigue siendo pública', (pathname) =>
    expect(guardRoles(match(pathname))).toEqual([]));

  it('conserva exactamente las direcciones declaradas', () =>
    expect(leafPaths(ROUTES).sort()).toEqual(
      [
        '/',
        '/splash',
        '/login',
        '/recuperar',
        '/recuperar/nueva',
        '/registro (index)',
        '/registro/cuenta',
        '/registro/consentimiento',
        '/registro/linea-base',
        '/registro/revision',
        '/registro/reconsentimiento',
        '/registro/completado',
        '/app (index)',
        '/app/estudiante',
        '/app/estudiante/chat',
        '/app/estudiante/chat/sesion/:idSesion',
        '/app/estudiante/chat/sin-conexion/:idSesion',
        '/app/estudiante/chat/demo-sin-conexion',
        '/app/estudiante/cronograma/contenido-vigente',
        '/app/estudiante/sos',
        '/app/estudiante/diario',
        '/app/estudiante/diario/nueva',
        '/app/estudiante/progreso',
        '/app/estudiante/progreso/frecuencia',
        '/app/estudiante/progreso/logros',
        '/app/estudiante/progreso/historico',
        '/app/estudiante/notificaciones',
        '/app/administrativo/notificaciones',
        '/app/administrativo/permisos-individuales',
        ...ADMIN_PATHS.map((path) =>
          path
            .replace(/\/cohortes\/co-1(?=\/|$)/, '/cohortes/:idCohorte')
            .replace('/seguimiento/P-7F3A91C2', '/seguimiento/:codigoParticipante')
            .replace('/u-1/informacion', '/:participantId/informacion')
            .replace('/c-1/', '/:contentId/')
            .replace('/s-1/unidades/u-1', '/:scheduleId/unidades/:unitId')
            .replace('/s-1/', '/:idSchedule/')
            .replace('/grupal/f-1', '/grupal/:flowId')
            .replace('/chat/sos/f-1', '/chat/sos/:flowId')
            .replace('/participantes/P-1A2B3C4D/', '/participantes/:codigoParticipante/')
            .replace('/sesiones/00000000-0000-4000-8000-000000000001/', '/sesiones/:idSesion/'),
        ),
        '*',
      ].sort(),
    ));
});
