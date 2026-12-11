import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import {
  FILTROS_UNIDAD_VACIOS,
  opcionesFiltros,
} from '../../services/filtrosUnidad.js';

import { initialGroupTreesState } from './utils/groupTreesState.js';
import { GroupTreesPage } from './GroupTreesPage.jsx';

let pageState;

vi.mock('./hooks/useGroupTreesPage.js', () => ({
  useGroupTreesPage: () => pageState,
}));

const noop = () => {};

const listado = {
  items: [
    {
      id: 'f-1',
      nombre: 'Grupal base',
      estado: 'PUBLICADO',
      version: 1,
      fechaCreacion: '2026-11-01T15:00:00.000Z',
      fechaPublicacion: '2026-11-02T15:00:00.000Z',
      fechaArchivado: null,
    },
    {
      id: 'f-2',
      nombre: 'Grupal v2',
      estado: 'BORRADOR',
      version: 2,
      fechaCreacion: '2026-11-03T15:00:00.000Z',
      fechaPublicacion: null,
      fechaArchivado: null,
    },
  ],
  page: 1,
  totalPages: 1,
  total: 2,
};

function render(state) {
  pageState = {
    ...initialGroupTreesState,
    filtros: FILTROS_UNIDAD_VACIOS,
    opciones: opcionesFiltros(state.unidades ?? [], FILTROS_UNIDAD_VACIOS),
    estado: '',
    changeNombre: noop,
    createFlow: noop,
    changeEstado: noop,
    changeFiltros: noop,
    clearFiltros: noop,
    changePage: noop,
    retry: noop,
    ...state,
  };

  return renderToStaticMarkup(
    <MemoryRouter>
      <GroupTreesPage />
    </MemoryRouter>,
  );
}

describe('GroupTreesPage (RF-25, listar y crear)', () => {
  it('cargando: aviso accesible y listado ocupado', () => {
    const html = render({});

    expect(html).toContain('Consultando flujos');
    expect(html).toContain('aria-busy="true"');
  });

  it('muestra cada flujo con su estado en texto y su versión', () => {
    const html = render({ status: 'ready', listado });

    expect(html).toContain('Grupal base');
    expect(html).toContain('Publicado');
    expect(html).toContain('Borrador');
    expect(html).toContain('Versión 2');
  });

  it('ofrece las unidades y dice a cuál pertenece cada flujo', () => {
    const html = render({
      status: 'ready',
      listado: {
        ...listado,
        items: [
          { ...listado.items[0], idUnidadTemporal: 'u-1' },
          listado.items[1],
        ],
      },
      idUnidad: 'u-1',
      unidades: [
        {
          id: 'u-1',
          nombre: 'Semana 1',
          orden: 1,
          fechaInicio: '2026-12-08',
          fechaFin: '2026-12-15',
          nombreCronograma: 'Cronograma A',
        },
      ],
      unidadError: 'Elige la unidad temporal del flujo.',
    });

    expect(html).toMatch(
      /Se creará en:.*<strong[^>]*>Cronograma A · Unidad 1 · Semana 1/,
    );
    expect(html).toMatch(/<p[^>]*>Cronograma A · Unidad 1 · Semana 1/);
    expect(html).toContain('Sin unidad temporal: se conserva');
    expect(html).toContain('Elige la unidad temporal del flujo.');
  });

  it('busca con un control por dato y cuenta los resultados', () => {
    const html = render({
      status: 'ready',
      listado,
      hayFiltros: true,
      filtros: { ...FILTROS_UNIDAD_VACIOS, cronograma: 'cr-1' },
      unidades: [
        {
          id: 'u-1',
          nombre: 'Semana 1',
          orden: 1,
          fechaInicio: '2026-12-08',
          fechaFin: '2026-12-15',
          idCronograma: 'cr-1',
          nombreCronograma: 'Cronograma A',
        },
      ],
    });

    expect(html).toContain('<option value="cr-1" selected="">Cronograma A<');
    expect(html).toContain('<option value="1">Unidad 1<');
    expect(html).toContain('<option value="Semana 1">Semana 1<');
    expect(html).toMatch(/<button[^>]*id="filtro-fechas"[^>]*>Todas</);
    expect(html).toContain('2 flujos encontrados');
    expect(html).toContain('Limpiar filtros');
    expect(html).toContain('hasta dejar una sola unidad temporal');
  });

  it('avisa si ninguna unidad incluye las fechas', () => {
    const html = render({
      status: 'ready',
      listado: { ...listado, items: [], total: 0 },
      unidades: [],
      hayFiltros: true,
      sinUnidades: true,
      filtros: {
        ...FILTROS_UNIDAD_VACIOS,
        desde: '2030-01-01',
        hasta: '2030-01-05',
      },
    });

    expect(html).toContain('Ninguna unidad incluye esas fechas.');
    expect(html).toContain('0 flujos encontrados');
  });

  it('si fallan las unidades lo dice y los flujos se siguen viendo', () => {
    const html = render({
      status: 'ready',
      listado,
      unidades: [],
      unidadesError: 'Sin permisos.',
    });

    expect(html).toContain('No se pudieron consultar las unidades');
    expect(html).toContain('Grupal base');
    expect(html).toMatch(
      /<select(?=[^>]*id="filtro-cronograma")[^>]*disabled=""/,
    );
  });

  it('con un borrador en la unidad deshabilita crear y ofrece abrirlo', () => {
    const html = render({
      status: 'ready',
      listado,
      idUnidad: 'u-1',
      borrador: { id: 'f-2', nombre: 'Grupal v2' },
    });

    expect(html).toContain('Ya hay un borrador: ábrelo o archívalo.');
    expect(html).toMatch(
      /href="\/app\/administrativo\/chat\/grupal\/f-2"[^>]*>Abrir el borrador «Grupal v2»/,
    );
    expect(html).toMatch(/<input(?=[^>]*id="flujo-nombre")[^>]*disabled=""/);
    expect(html).toMatch(/<button(?=[^>]*type="submit")[^>]*disabled=""/);
  });

  it('sin borrador en la unidad el formulario queda habilitado', () => {
    const html = render({ status: 'ready', listado, idUnidad: 'u-1' });

    expect(html).not.toContain('Ya hay un borrador');
    expect(html).not.toMatch(
      /<input(?=[^>]*id="flujo-nombre")[^>]*disabled=""/,
    );
  });

  it('sin flujos invita a crear el primero', () => {
    const html = render({
      status: 'ready',
      listado: { ...listado, items: [] },
    });

    expect(html).toContain('Aún no hay flujos grupales');
  });

  it('sin flujos con un filtro activo lo dice', () => {
    const html = render({
      status: 'ready',
      estado: 'ARCHIVADO',
      hayFiltros: true,
      listado: { ...listado, items: [] },
    });

    expect(html).toContain('No hay flujos grupales con esos filtros');
  });

  it('error al consultar: mensaje del backend y Reintentar', () => {
    const html = render({ status: 'error', loadError: 'Sin permisos.' });

    expect(html).toContain('role="alert"');
    expect(html).toContain('Sin permisos.');
    expect(html).toContain('Reintentar');
  });

  it('la paginación solo aparece con más de una página', () => {
    expect(render({ status: 'ready', listado })).not.toContain(
      'Paginación de flujos',
    );
    expect(
      render({ status: 'ready', listado: { ...listado, totalPages: 3 } }),
    ).toContain('Página 1 de 3');
  });

  it('formulario: error de nombre visible como texto', () => {
    const html = render({ nombreError: 'Escribe un nombre para el flujo.' });

    expect(html).toContain('Escribe un nombre para el flujo.');
    expect(html).toContain('Crear flujo');
  });

  it('formulario: aviso de éxito y de error al crear', () => {
    expect(
      render({ creation: { status: 'success', message: 'Flujo «X» creado.' } }),
    ).toContain('Flujo «X» creado.');

    const error = render({
      creation: { status: 'error', message: 'No se pudo.' },
    });
    expect(error).toContain('No se pudo crear el flujo');
    expect(error).toContain('No se pudo.');
  });
});
