import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AdminLayout } from './AdminLayout.jsx';

vi.mock('@/app/providers/index.js', () => ({
  useAuth: () => ({
    user: { email: 'admin.prueba@example.com' },
    role: 'ADMINISTRATIVO',
  }),
}));

vi.mock('@/features/notifications/index.js', async (importOriginal) => ({
  ...(await importOriginal()),
  PushNotificationsPrompt: ({ showBanner, isTeam }) => (
    <p data-push-team={String(isTeam)} data-push-banner={String(showBanner)} />
  ),
}));

vi.mock('@/shared/hooks/useLogoutHandler.jsx', () => ({
  useLogoutHandler: () => () => {},
}));

function render(path) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="*" element={<p>Contenido de la página</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function activeLinks(html) {
  return [...html.matchAll(/<a[^>]*aria-current="page"[^>]*>[\s\S]*?<\/a>/g)].map(
    ([link]) => link.replace(/<[^>]+>/g, '').trim(),
  );
}

describe('Layout administrativo', () => {
  it('RF-43: no muestra el botón SOS del estudiante', () => {
    const html = render('/app/administrativo');

    expect(html).not.toContain('Tengo ganas de vapear');
  });

  it('muestra el contenido de la página dentro del área principal', () => {
    const html = render('/app/administrativo');

    expect(html).toMatch(
      /<main id="contenido-administrativo"[^>]*>[\s\S]*Contenido de la página[\s\S]*<\/main>/,
    );
    expect(html.match(/<main/g)).toHaveLength(1);
  });

  it('RF-94: revisa las notificaciones del equipo y solo muestra el aviso en el inicio', () => {
    const inicio = render('/app/administrativo');
    const otra = render('/app/administrativo/cronograma');

    expect(inicio).toContain('data-push-team="true"');
    expect(inicio).toContain('data-push-banner="true"');
    expect(otra).toContain('data-push-team="true"');
    expect(otra).toContain('data-push-banner="false"');
  });

  it('usa navegación con enlaces, no pestañas', () => {
    const html = render('/app/administrativo');

    expect(html).toContain('<nav aria-label="Navegación administrativa"');
    expect(html).not.toContain('role="tab"');
    expect(html).toContain('href="/app/administrativo/cronograma"');
    expect(html).toContain('href="/app/administrativo/chat/modalidad"');
    expect(html).toContain('href="/app/administrativo?tab=POBLACION"');
    expect(html).toContain('href="/app/administrativo?tab=AJUSTES"');
  });

  it.each([
    ['/app/administrativo', 'Dashboard'],
    ['/app/administrativo?tab=POBLACION', 'Población'],
    ['/app/administrativo?tab=AJUSTES', 'Ajustes'],
    ['/app/administrativo/cronograma/s-1/panel', 'Cronogramas'],
    ['/app/administrativo/cronograma/contenidos/c-1/recursos', 'Cronogramas'],
    ['/app/administrativo/chat/arboles', 'Chat'],
    ['/app/administrativo/configuracion/umbrales', 'Parámetros'],
  ])('en %s marca activa la sección %s', (path, label) => {
    const links = activeLinks(render(path));

    // Barra lateral (escritorio) y barra compacta (tableta).
    expect(links).toEqual([label, label]);
  });

  it('RF-79 y RF-136: Parámetros enlaza a la configuración de umbrales en escritorio y tableta, sin duplicar Ajustes', () => {
    const html = render('/app/administrativo/configuracion/umbrales');
    const links = (href) => html.split(`href="${href}"`).slice(1);

    // Barra lateral (escritorio) y barra compacta (tableta); el menú móvil usa la misma lista.
    expect(links('/app/administrativo/configuracion/umbrales')).toHaveLength(2);
    expect(links('/app/administrativo?tab=AJUSTES')).toHaveLength(2);
    expect(html).toMatch(/<span class="truncate font-bold[^"]*">Parámetros<\/span>/);
    expect(html.match(/<main/g)).toHaveLength(1);
  });

  it('identifica el área y ofrece cerrar sesión', () => {
    const html = render('/app/administrativo');

    expect(html).toContain('Administración');
    expect(html).toContain('Administrativo');
    expect(html).toContain('admin.prueba@example.com');
    expect(html).toMatch(/<button[^>]*>[\s\S]*?Salir<\/button>/);
  });

  it('el menú móvil empieza cerrado y es accesible', () => {
    const html = render('/app/administrativo/cronograma');

    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Abrir menú"');
    expect(html).toMatch(/aria-controls="[^"]+"/);
  });

  it('ofrece un enlace para saltar al contenido', () =>
    expect(render('/app/administrativo')).toContain(
      'href="#contenido-administrativo"',
    ));
});
