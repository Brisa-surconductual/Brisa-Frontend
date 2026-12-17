import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { SosFlowsPage } from './SosFlowsPage.jsx';

let pageState;

vi.mock('./hooks/useSosFlowsPage.js', () => ({
  useSosFlowsPage: () => pageState,
}));

const flujo = (id, estado, version) => ({
  id,
  nombre: `Protocolo ${version}`,
  estado,
  version,
  fechaCreacion: '2026-12-01T15:00:00.000Z',
  fechaPublicacion: null,
});

function render(state) {
  pageState = {
    status: 'ready',
    flujos: [],
    loadError: '',
    nombre: '',
    nombreError: '',
    creation: { status: 'idle', message: '' },
    borrador: null,
    changeNombre: () => {},
    createFlow: () => {},
    retry: () => {},
    ...state,
  };
  return renderToStaticMarkup(
    <MemoryRouter>
      <SosFlowsPage />
    </MemoryRouter>,
  );
}

describe('SosFlowsPage (RF-43, flujo del botón SOS)', () => {
  it('explica a psicología qué debe tener el flujo', () => {
    const html = render({});

    expect(html).toContain(
      'Del 0 al 10, ¿qué tan fuerte es tu deseo de vapear ahora?',
    );
    expect(html).toContain('El primer nodo ya viene creado');
    expect(html).toContain('60 segundos');
  });

  it('enlaza cada versión con su árbol del SOS', () => {
    const html = render({ flujos: [flujo('f-1', 'PUBLICADO', 1)] });

    expect(html).toContain('href="/app/administrativo/chat/sos/f-1"');
    expect(html).toContain('Publicado');
    expect(html).toContain('Versión 1');
  });

  it('con un borrador abierto no deja crear otro y ofrece abrirlo', () => {
    const html = render({
      flujos: [flujo('f-2', 'BORRADOR', 2)],
      borrador: flujo('f-2', 'BORRADOR', 2),
    });

    expect(html).toContain('disabled=""');
    expect(html).toContain('Abrir el borrador');
    expect(html).toContain('href="/app/administrativo/chat/sos/f-2"');
  });

  it('cargando: aviso accesible', () => {
    expect(render({ status: 'loading' })).toContain('Consultando flujos');
  });
});
