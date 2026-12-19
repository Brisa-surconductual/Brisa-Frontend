import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { StudentLayout } from './StudentLayout.jsx';
import {
  STUDENT_NAV_ITEMS,
  STUDENT_SECTION,
  getActiveStudentSection,
} from './studentNavigation.js';

const { logoutHandler, useLogoutHandler } = vi.hoisted(() => {
  const handler = () => {};
  return {
    logoutHandler: handler,
    useLogoutHandler: vi.fn(() => handler),
  };
});

vi.mock('@/shared/hooks/useLogoutHandler.jsx', () => ({ useLogoutHandler }));

function render(path) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<StudentLayout />}>
          <Route path="*" element={<p>Contenido de la página</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function navBlocks(html) {
  return [...html.matchAll(/<nav[^>]*>[\s\S]*?<\/nav>/g)].map(([block]) => block);
}

describe('Sección activa del estudiante', () => {
  it.each([
    ['/app/estudiante', STUDENT_SECTION.INICIO],
    ['/app/estudiante/', STUDENT_SECTION.INICIO],
    ['/app/estudiante/cronograma/contenido-vigente', STUDENT_SECTION.CONTENIDO],
    ['/app/estudiante/chat', STUDENT_SECTION.CHAT],
    ['/app/estudiante/chat/', STUDENT_SECTION.CHAT],
    ['/app/estudiante/chat/sesion/abc', STUDENT_SECTION.CHAT],
    ['/app/estudiante/chat/sin-conexion/abc', STUDENT_SECTION.CHAT],
    // RF-73: Progreso en «Mi progreso» y en todas sus subrutas.
    ['/app/estudiante/progreso', STUDENT_SECTION.PROGRESO],
    ['/app/estudiante/progreso/', STUDENT_SECTION.PROGRESO],
    ['/app/estudiante/progreso/frecuencia', STUDENT_SECTION.PROGRESO],
    ['/app/estudiante/progreso/logros', STUDENT_SECTION.PROGRESO],
    // RF-76: el histórico de indicadores es subruta de Progreso.
    ['/app/estudiante/progreso/historico', STUDENT_SECTION.PROGRESO],
    ['/app/estudiante/progresos', null],
    ['/app/estudiante/progreso-x/logros', null],
    ['/app/administrativo/progreso', null],
    ['/app/administrativo/cronograma/progreso', null],
    // RF-43: la intervención SOS no es una conversación ordinaria.
    ['/app/estudiante/sos', null],
    ['/app/estudiante/chatx', null],
    ['/app/administrativo', null],
  ])('%s → %s', (pathname, expected) =>
    expect(getActiveStudentSection(pathname)).toBe(expected));

  it('solo navega a rutas reales del estudiante', () =>
    expect(STUDENT_NAV_ITEMS.map(({ to }) => to)).toEqual([
      '/app/estudiante',
      '/app/estudiante/chat',
      '/app/estudiante/progreso',
      '/app/estudiante/cronograma/contenido-vigente',
    ]));
});

describe('Layout del estudiante', () => {
  it('muestra la página dentro de un único <main>', () => {
    const html = render('/app/estudiante');

    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html.match(/<header/g)).toHaveLength(1);
    expect(html).toMatch(
      /<main id="contenido-estudiante"[^>]*>[\s\S]*Contenido de la página[\s\S]*<\/main>/,
    );
  });

  it.each([
    ['/app/estudiante', 'Inicio'],
    ['/app/estudiante/cronograma/contenido-vigente', 'Contenido vigente'],
    ['/app/estudiante/chat', 'Chat'],
    ['/app/estudiante/chat/sesion/abc', 'Chat'],
    ['/app/estudiante/progreso', 'Progreso'],
    ['/app/estudiante/progreso/frecuencia', 'Progreso'],
    ['/app/estudiante/progreso/logros', 'Progreso'],
    ['/app/estudiante/progreso/historico', 'Progreso'],
  ])('en %s marca activa "%s" en ambas navegaciones', (path, label) => {
    const html = render(path);
    const active = [
      ...html.matchAll(/<a[^>]*aria-current="page"[^>]*>[\s\S]*?<\/a>/g),
    ].map(([link]) => link);

    // Encabezado (tableta y escritorio) y barra inferior (móvil).
    expect(active).toHaveLength(2);
    expect(active[0]).toContain(label);
    expect(active[1]).toContain(`aria-label="${label}"`);
  });

  it('la navegación usa enlaces reales, sin pestañas ni botones deshabilitados', () => {
    const blocks = navBlocks(render('/app/estudiante'));

    expect(blocks).toHaveLength(2);
    for (const block of blocks) {
      expect(block).toContain('aria-label="Navegación del estudiante"');
      expect(block.match(/<a /g)).toHaveLength(4);
      expect(block).not.toContain('<button');
      expect(block).not.toContain('role="tab"');
      expect(block).not.toContain('disabled');
    }
  });

  it('los módulos futuros no aparecen como enlaces de navegación', () => {
    const navigation = navBlocks(render('/app/estudiante')).join('');

    for (const futureModule of ['Diario', 'Mascota', 'Perfil']) {
      expect(navigation).not.toContain(futureModule);
    }
  });

  it('la barra inferior móvil reparte cuatro destinos con ícono y etiqueta visibles', () => {
    const bottom = navBlocks(render('/app/estudiante'))[1];

    expect(bottom).toContain('grid-cols-4');
    expect(bottom).not.toContain('grid-cols-3');
    for (const label of ['Inicio', 'Chat', 'Progreso', 'Contenido']) {
      expect(bottom).toContain(`<span aria-hidden="true">${label}</span>`);
    }
    expect(bottom.match(/<svg/g)).toHaveLength(4);
    expect(bottom.match(/focus-visible:outline-2/g)).toHaveLength(4);
    // Cada destino ocupa la altura completa de la barra (64 px, objetivo táctil).
    expect(bottom).toContain('h-[64px]');
    expect(bottom.match(/<li class="flex">/g)).toHaveLength(4);
  });

  it('RF-73: Progreso va entre Chat y Contenido en ambas navegaciones', () => {
    for (const block of navBlocks(render('/app/estudiante'))) {
      const order = ['Inicio', 'Chat', 'Progreso', 'Contenido'].map((label) =>
        block.indexOf(label));
      expect(order.every((position) => position >= 0)).toBe(true);
      expect(order).toEqual([...order].sort((a, b) => a - b));
      expect(block).toContain('href="/app/estudiante/progreso"');
    }
  });

  it('en la intervención SOS ninguna sección queda activa', () =>
    expect(render('/app/estudiante/sos')).not.toContain('aria-current="page"'));

  it('cierra sesión con el mecanismo existente (useLogoutHandler)', () => {
    useLogoutHandler.mockClear();

    const html = render('/app/estudiante');

    expect(useLogoutHandler).toHaveBeenCalled();
    expect(logoutHandler).toBeTypeOf('function');
    expect(html).toMatch(/<button type="button"[^>]*>[\s\S]*?Salir<\/button>/);
  });

  it('respeta el área segura y reserva la altura de la barra inferior', () => {
    const html = render('/app/estudiante');

    expect(html).toContain('pb-[env(safe-area-inset-bottom)]');
    expect(html).toContain('pb-[calc(64px+env(safe-area-inset-bottom)+var(--space-6))]');
  });

  it.each([
    '/app/estudiante',
    '/app/estudiante/cronograma/contenido-vigente',
    '/app/estudiante/chat/sesion/abc',
    '/app/estudiante/progreso',
  ])('RF-43: %s muestra un único botón SOS, fuera de la navegación', (path) => {
    const html = render(path);
    const botones = [...html.matchAll(/<button[^>]*>[\s\S]*?<\/button>/g)]
      .map(([b]) => b)
      .filter((b) => b.includes('Tengo ganas de vapear'));

    expect(botones).toHaveLength(1);
    expect(botones[0]).toContain('type="button"');
    // Flota sobre la barra inferior móvil sin taparla.
    expect(botones[0]).toContain('bottom-[calc(64px+env(safe-area-inset-bottom)+var(--space-3))]');
    expect(navBlocks(html).join('')).not.toContain('Tengo ganas de vapear');
  });

  it('RF-43: marca el encabezado y la barra inferior como límites del botón arrastrable', () => {
    const html = render('/app/estudiante');

    expect(html).toMatch(/<header data-sos-limite="superior"/);
    expect(html).toMatch(/<nav[^>]*data-sos-limite="inferior"[^>]*md:hidden/);
  });

  it('RF-43: dentro de la intervención SOS no se muestra otro botón', () =>
    expect(render('/app/estudiante/sos')).not.toContain('Tengo ganas de vapear'));

  it('ofrece un enlace para saltar al contenido', () =>
    expect(render('/app/estudiante')).toContain('href="#contenido-estudiante"'));
});
