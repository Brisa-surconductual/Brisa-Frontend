import {
  Bell,
  CalendarRange,
  LayoutDashboard,
  Layers,
  MessagesSquare,
  ScrollText,
  Sprout,
  Settings,
  SlidersHorizontal,
  Users,
} from 'lucide-react';

import { ADMINISTRATIVE_TAB } from '@/shared/data/administrativeTabs.js';

const ADMIN_HOME = '/app/administrativo';

export const ADMIN_SECTION = Object.freeze({
  DASHBOARD: ADMINISTRATIVE_TAB.DASHBOARD,
  POBLACION: ADMINISTRATIVE_TAB.POBLACION,
  CRONOGRAMA: ADMINISTRATIVE_TAB.CRONOGRAMA,
  // Cohortes (M08) no es una pestaña del panel: su id es local.
  COHORTES: 'COHORTES',
  CHAT: ADMINISTRATIVE_TAB.CHAT,
  // Contenido de notificaciones (RF-138), tampoco es pestaña del panel.
  NOTIFICACIONES: 'NOTIFICACIONES',
  // Auditoría (M08, RF-123) tampoco es una pestaña del panel.
  AUDITORIA: 'AUDITORIA',
  // Parámetros de seguimiento (M08, RF-79 y RF-136): ruta propia, no es
  // una pestaña del panel ni reemplaza a Ajustes.
  PARAMETROS: 'PARAMETROS',
  // Cambios de Brisa (M06, RF-119), tampoco es una pestaña del panel.
  BRISA: 'BRISA',
  AJUSTES: ADMINISTRATIVE_TAB.AJUSTES,
});

/*
 * Navegación administrativa. Solo destinos existentes:
 * Población y Ajustes son pestañas del panel principal
 * (?tab=), igual que antes; Chat abre su sección Modalidad.
 */
export const ADMIN_NAV_ITEMS = Object.freeze([
  Object.freeze({
    id: ADMIN_SECTION.DASHBOARD,
    label: 'Dashboard',
    Icon: LayoutDashboard,
    to: Object.freeze({ pathname: ADMIN_HOME }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.POBLACION,
    label: 'Población',
    Icon: Users,
    to: Object.freeze({
      pathname: ADMIN_HOME,
      search: `?tab=${ADMIN_SECTION.POBLACION}`,
    }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.CRONOGRAMA,
    label: 'Cronogramas',
    Icon: CalendarRange,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/cronograma` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.COHORTES,
    label: 'Cohortes',
    Icon: Layers,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/cohortes` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.CHAT,
    label: 'Chat',
    Icon: MessagesSquare,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/chat/modalidad` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.NOTIFICACIONES,
    label: 'Notificaciones',
    Icon: Bell,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/notificaciones` }),
  }),
  // Provisional: visible para el rol administrativo; la autorización
  // real de la consulta la decide el backend (RF-123, RF-04).
  Object.freeze({
    id: ADMIN_SECTION.AUDITORIA,
    label: 'Auditoría',
    Icon: ScrollText,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/auditoria` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.PARAMETROS,
    label: 'Parámetros',
    Icon: SlidersHorizontal,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/configuracion/umbrales` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.BRISA,
    label: 'Historial de Brisa',
    Icon: Sprout,
    to: Object.freeze({ pathname: `${ADMIN_HOME}/narrativa/brisa` }),
  }),
  Object.freeze({
    id: ADMIN_SECTION.AJUSTES,
    label: 'Ajustes',
    Icon: Settings,
    to: Object.freeze({
      pathname: ADMIN_HOME,
      search: `?tab=${ADMIN_SECTION.AJUSTES}`,
    }),
  }),
]);

const HOME_TABS = Object.freeze([
  ADMIN_SECTION.POBLACION,
  ADMIN_SECTION.AJUSTES,
]);

// Quita las barras finales sin regex (evita backtracking sobre rutas largas).
function quitarBarrasFinales(ruta) {
  let fin = ruta.length;
  while (fin > 0 && ruta[fin - 1] === '/') fin -= 1;
  return ruta.slice(0, fin);
}

/*
 * Sección activa según la URL. Todas las páginas internas de
 * cronogramas y de chat cuentan como su sección. En el panel
 * principal manda ?tab= con la misma regla que el panel: un
 * valor desconocido equivale al Dashboard.
 */
export function getActiveAdminSection(pathname, search = '') {
  const path = quitarBarrasFinales(pathname);

  if (path.startsWith(`${ADMIN_HOME}/cronograma`)) {
    return ADMIN_SECTION.CRONOGRAMA;
  }

  if (path.startsWith(`${ADMIN_HOME}/cohortes`)) {
    return ADMIN_SECTION.COHORTES;
  }

  if (path.startsWith(`${ADMIN_HOME}/chat`)) {
    return ADMIN_SECTION.CHAT;
  }

  if (path.startsWith(`${ADMIN_HOME}/notificaciones`)) {
    return ADMIN_SECTION.NOTIFICACIONES;
  }

  if (path.startsWith(`${ADMIN_HOME}/auditoria`)) {
    return ADMIN_SECTION.AUDITORIA;
  }

  if (path.startsWith(`${ADMIN_HOME}/configuracion/umbrales`)) {
    return ADMIN_SECTION.PARAMETROS;
  }

  if (path.startsWith(`${ADMIN_HOME}/narrativa/brisa`)) {
    return ADMIN_SECTION.BRISA;
  }

  // Permisos individuales (RF-04) se abre desde Ajustes.
  if (path.startsWith(`${ADMIN_HOME}/permisos-individuales`)) {
    return ADMIN_SECTION.AJUSTES;
  }

  if (path === ADMIN_HOME) {
    const tab = new URLSearchParams(search).get('tab');

    return HOME_TABS.includes(tab) ? tab : ADMIN_SECTION.DASHBOARD;
  }

  return null;
}

export function getAdminSectionLabel(sectionId) {
  return ADMIN_NAV_ITEMS.find(({ id }) => id === sectionId)?.label ?? '';
}
