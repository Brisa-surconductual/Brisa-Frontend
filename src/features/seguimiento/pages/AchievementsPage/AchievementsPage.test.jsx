import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  classifyAchievementsError,
  interpretAchievements,
  invalidAchievementsResponse,
} from '../../services/achievements.js';
import {
  CONDITION_MARK,
  emptyCatalog,
  mixedAchievements,
  noneAchieved,
} from '../../test-utils/achievementsFixtures.js';
import { ACHIEVEMENTS_LOAD_STATUS as L } from '../../types/achievements.js';

import { AchievementsPage } from './index.js';

const state = vi.hoisted(() => ({ value: null, reload: null }));

vi.mock('./hooks/useAchievementsPage.js', () => ({
  useAchievementsPage: () => state.value,
}));

function ready(data) {
  return {
    load: { status: L.READY, error: null },
    view: interpretAchievements(data).view,
    isLoading: false,
    reload: state.reload,
  };
}

const failed = (failure) => ({
  load: { status: failure.status, error: failure },
  view: null,
  isLoading: false,
  reload: state.reload,
});

const http = (status, codigo, mensaje = 'Mensaje del backend.') =>
  classifyAchievementsError(
    toApiError({ response: { status, data: { status, codigo, mensaje } } }),
  );

function render(value) {
  state.value = value;
  return renderToStaticMarkup(
    <MemoryRouter>
      <AchievementsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.reload = vi.fn();
});

describe('AchievementsPage (RF-72)', () => {
  it('cargando: región ocupada, sin logros ni errores', () => {
    const html = render({
      load: { status: L.LOADING, error: null },
      view: null,
      isLoading: true,
      reload: state.reload,
    });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Cargando tus logros');
    expect(html).not.toContain('logros alcanzados');
    expect(html).not.toContain('role="alert"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Actualizar/);
  });

  it('título, regreso a Progreso y actualización accesibles', () => {
    const html = render(ready(mixedAchievements()));

    expect(html).toContain('aria-labelledby="logros-titulo"');
    expect(html).toMatch(/<h1[^>]*id="logros-titulo"[^>]*>Mis logros<\/h1>/);
    // RF-73: «Volver a Progreso» lleva al resumen «Mi progreso».
    expect(html).toContain('href="/app/estudiante/progreso"');
    expect(html).toContain('Volver a Progreso');
    expect(html).toContain('Actualizar</button>');
    expect(html).not.toContain('disabled=""');
  });

  it('alcanzados y pendientes: conteo oficial, grupos, fecha e íconos con texto', () => {
    const html = render(ready(mixedAchievements()));

    expect(html).toContain('3 de 6 logros alcanzados');
    expect(html).toMatch(/<h2[^>]*id="logros-alcanzados"[^>]*>Alcanzados<\/h2>/);
    expect(html).toMatch(/<h2[^>]*id="logros-pendientes"[^>]*>Por alcanzar<\/h2>/);
    expect(html.match(/<li[\s>]/g)).toHaveLength(6);
    expect(html).toContain('Logro LOG-01</h3>');
    expect(html).toContain('Descripción sintética de LOG-01.');
    expect(html).toContain('Alcanzado el 22 de noviembre de 2026');
    expect(html.match(/>Por alcanzar</g).length).toBeGreaterThanOrEqual(3);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html.indexOf('logros-alcanzados')).toBeLessThan(html.indexOf('logros-pendientes'));
  });

  it('nunca muestra condiciones técnicas ni elementos de M06', () => {
    const html = render(ready(mixedAchievements()));

    expect(html).not.toContain(CONDITION_MARK);
    expect(html).not.toContain('&gt;=');
    expect(html).not.toMatch(/insignia|recompensa|puntos|--accent-/i);
  });

  it('cero logros alcanzados no es un catálogo vacío', () => {
    const html = render(ready(noneAchieved()));

    expect(html).toContain('0 de 6 logros alcanzados');
    expect(html).toContain('Todavía no has alcanzado logros');
    expect(html).not.toContain('id="logros-alcanzados"');
    expect(html.match(/<li[\s>]/g)).toHaveLength(6);
    expect(html).not.toContain('no hay logros disponibles');
  });

  it('catálogo realmente vacío: aviso propio, sin conteo ni listas', () => {
    const html = render(ready(emptyCatalog()));

    expect(html).toContain('Por ahora no hay logros disponibles en el programa.');
    expect(html).not.toContain('logros alcanzados');
    expect(html).not.toMatch(/<li[\s>]/);
  });

  it('401: redirige al inicio de sesión', () => {
    expect(render(failed(http(401, 'NO_AUTENTICADO')))).toBe('');
  });

  it('403: acceso denegado propio, sin el mensaje del backend ni reintento', () => {
    const html = render(failed(http(403, 'ROL_NO_PERMITIDO')));

    expect(html).toContain('role="alert"');
    expect(html).toContain('No tienes acceso a esta consulta');
    expect(html).not.toContain('Mensaje del backend.');
    expect(html).not.toContain('Reintentar');
    expect(html).not.toMatch(/<li[\s>]/);
  });

  it('red: texto común sin conexión y reintento', () => {
    const html = render(failed(classifyAchievementsError(toApiError(new Error('Network Error')))));

    expect(html).toContain('No hay conexión');
    expect(html).toContain('Reintentar');
    expect(html).not.toMatch(/<li[\s>]/);
  });

  it('5xx: mensaje del backend con reintento', () => {
    const html = render(failed(http(500, 'ERROR_INTERNO')));

    expect(html).toContain('Mensaje del backend.');
    expect(html).toContain('Reintentar');
    expect(html).not.toMatch(/<li[\s>]/);
  });

  it('respuesta inválida: aviso propio con reintento y sin logros parciales', () => {
    const html = render(failed(invalidAchievementsResponse()));

    expect(html).toContain('no pudimos interpretar');
    expect(html).toContain('Reintentar');
    expect(html).not.toMatch(/<li[\s>]/);
    expect(html).not.toContain('logros alcanzados');
  });

  it('el reintento y «Actualizar» usan la recarga manual del hook', () => {
    state.value = failed(invalidAchievementsResponse());
    const handlers = [];
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== 'object' || !node.props) return;
      if (node.props.onClick) handlers.push(node.props.onClick);
      if (node.props.onRetry) handlers.push(node.props.onRetry);
      walk(node.props.children);
    };

    // La página es delgada: se recorre su árbol sin montarla.
    walk(AchievementsPage());

    expect(handlers).toEqual([state.reload, state.reload]);
  });
});
