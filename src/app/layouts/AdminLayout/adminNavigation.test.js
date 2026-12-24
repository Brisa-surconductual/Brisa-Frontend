import { describe, expect, it } from 'vitest';
import { ScrollText, SlidersHorizontal } from 'lucide-react';

import {
  ADMIN_NAV_ITEMS,
  ADMIN_SECTION,
  getActiveAdminSection,
  getAdminSectionLabel,
} from './adminNavigation.js';

describe('Sección administrativa activa', () => {
  it.each([
    ['/app/administrativo', '', ADMIN_SECTION.DASHBOARD],
    ['/app/administrativo/', '', ADMIN_SECTION.DASHBOARD],
    ['/app/administrativo', '?tab=POBLACION', ADMIN_SECTION.POBLACION],
    ['/app/administrativo', '?tab=AJUSTES', ADMIN_SECTION.AJUSTES],
    // Igual que el panel: un ?tab= desconocido es el Dashboard.
    ['/app/administrativo', '?tab=CHAT', ADMIN_SECTION.DASHBOARD],
    ['/app/administrativo', '?tab=OTRA', ADMIN_SECTION.DASHBOARD],
  ])('%s%s → %s', (pathname, search, expected) =>
    expect(getActiveAdminSection(pathname, search)).toBe(expected));

  it.each([
    '/app/administrativo/cronograma',
    '/app/administrativo/cronograma/crear',
    '/app/administrativo/cronograma/pausas',
    '/app/administrativo/cronograma/pausas/nueva',
    '/app/administrativo/cronograma/progreso',
    '/app/administrativo/cronograma/progreso/u-1/informacion-temporal',
    '/app/administrativo/cronograma/contenidos',
    '/app/administrativo/cronograma/contenidos/c-1/editar',
    '/app/administrativo/cronograma/contenidos/c-1/recursos',
    '/app/administrativo/cronograma/s-1/panel',
    '/app/administrativo/cronograma/s-1/crear-unidad',
    '/app/administrativo/cronograma/s-1/unidades/u-1',
    '/app/administrativo/cronograma/s-1/unidades/u-1/contenido',
  ])('%s pertenece a Cronogramas', (pathname) =>
    expect(getActiveAdminSection(pathname)).toBe(ADMIN_SECTION.CRONOGRAMA));

  it.each([
    '/app/administrativo/chat/modalidad',
    '/app/administrativo/chat/arboles',
  ])('%s pertenece a Chat', (pathname) =>
    expect(getActiveAdminSection(pathname)).toBe(ADMIN_SECTION.CHAT));

  it.each([
    '/app/administrativo/cohortes',
    '/app/administrativo/cohortes/',
    '/app/administrativo/cohortes/nueva',
    '/app/administrativo/cohortes/c-1',
    '/app/administrativo/cohortes/c-1/editar',
  ])('%s pertenece a Cohortes', (pathname) =>
    expect(getActiveAdminSection(pathname)).toBe(ADMIN_SECTION.COHORTES));

  it.each([
    '/app/administrativo/auditoria',
    '/app/administrativo/auditoria/',
  ])('%s pertenece a Auditoría', (pathname) =>
    expect(getActiveAdminSection(pathname)).toBe(ADMIN_SECTION.AUDITORIA));

it.each([
  '/app/administrativo/configuracion/umbrales',
  '/app/administrativo/configuracion/umbrales/',
])('%s pertenece a Parámetros (RF-79, RF-136), no a Ajustes', (pathname) =>
  expect(getActiveAdminSection(pathname)).toBe(ADMIN_SECTION.PARAMETROS));

it('/app/administrativo/notificaciones pertenece a Notificaciones', () =>
  expect(getActiveAdminSection('/app/administrativo/notificaciones')).toBe(
    ADMIN_SECTION.NOTIFICACIONES,
  ));

  it('fuera del área administrativa no marca ninguna sección', () =>
    expect(getActiveAdminSection('/app/estudiante')).toBeNull());
});

describe('Elementos de navegación', () => {
  it('ofrece las ocho secciones reales en orden', () =>
    expect(ADMIN_NAV_ITEMS.map(({ label }) => label)).toEqual([
      'Dashboard',
      'Población',
      'Cronogramas',
      'Cohortes',
      'Chat',
      'Notificaciones',
      'Auditoría',
      'Parámetros',
      'Historial de Brisa',
      'Ajustes',
    ]));

  it('Auditoría usa el ícono ScrollText y su propia ruta', () => {
    const item = ADMIN_NAV_ITEMS.find(({ id }) => id === ADMIN_SECTION.AUDITORIA);

    expect(item.Icon).toBe(ScrollText);
    expect(item.to).toEqual({ pathname: '/app/administrativo/auditoria' });
  });

  it('Parámetros usa SlidersHorizontal, su propia ruta y no duplica Ajustes', () => {
    const item = ADMIN_NAV_ITEMS.find(({ id }) => id === ADMIN_SECTION.PARAMETROS);
    const settings = ADMIN_NAV_ITEMS.find(({ id }) => id === ADMIN_SECTION.AJUSTES);

    expect(item.Icon).toBe(SlidersHorizontal);
    expect(item.to).toEqual({ pathname: '/app/administrativo/configuracion/umbrales' });
    expect(settings.to).toEqual({ pathname: '/app/administrativo', search: '?tab=AJUSTES' });
    expect(ADMIN_NAV_ITEMS.filter(({ label }) => label === 'Ajustes')).toHaveLength(1);
    expect(new Set(ADMIN_NAV_ITEMS.map(({ id }) => id)).size).toBe(ADMIN_NAV_ITEMS.length);
  });

  it('cada enlace marca activa su propia sección', () => {
    for (const { id, to } of ADMIN_NAV_ITEMS) {
      expect(getActiveAdminSection(to.pathname, to.search ?? '')).toBe(id);
    }
  });

  it('expone la etiqueta de cada sección', () => {
    expect(getAdminSectionLabel(ADMIN_SECTION.CRONOGRAMA)).toBe('Cronogramas');
    expect(getAdminSectionLabel(ADMIN_SECTION.COHORTES)).toBe('Cohortes');
    expect(getAdminSectionLabel(ADMIN_SECTION.AUDITORIA)).toBe('Auditoría');
    expect(getAdminSectionLabel(ADMIN_SECTION.PARAMETROS)).toBe('Parámetros');
    expect(getAdminSectionLabel(null)).toBe('');
  });
});
