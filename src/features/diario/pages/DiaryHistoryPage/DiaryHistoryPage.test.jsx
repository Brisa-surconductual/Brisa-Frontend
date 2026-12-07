import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import {
  ESTADO_LISTA,
  FILTROS_VACIOS,
} from '../../services/historialDiario.js';
import { TEXTO_HISTORIAL } from '../../types/diario.js';

import { DiaryHistoryPage } from './DiaryHistoryPage.jsx';
import { useDiaryHistoryPage } from './hooks/useDiaryHistoryPage.js';
import { useEstadosFiltro } from './hooks/useEstadosFiltro.js';

vi.mock('./hooks/useDiaryHistoryPage.js', () => ({
  useDiaryHistoryPage: vi.fn(),
}));
vi.mock('./hooks/useEstadosFiltro.js', () => ({ useEstadosFiltro: vi.fn() }));

const entrada = {
  id: 'e1',
  texto: 'Entrada ficticia <b>sin formato</b>',
  etiquetaEstado: 'Etiqueta antigua',
  nivel: 3,
  noSeguro: false,
  fechaHoraRegistro: '2026-11-29T04:30:00.000Z',
};
const pagina = {
  actual: 1,
  totalPaginas: 2,
  limit: 20,
  hayAnterior: false,
  haySiguiente: true,
};
const unica = { ...pagina, totalPaginas: 1, haySiguiente: false };
const listo = (lista, items = [], paginacion = pagina) => ({
  estado: 'listo',
  lista,
  items,
  total: items.length,
  pagina: paginacion,
});

function pintar(consulta, { estados = [], ...extra } = {}) {
  useEstadosFiltro.mockReturnValue(estados);
  useDiaryHistoryPage.mockReturnValue({
    borrador: FILTROS_VACIOS,
    consulta,
    rangoInvalido: false,
    filtrosActivos: 0,
    reintentar: () => {},
    ...extra,
  });
  return renderToStaticMarkup(
    <MemoryRouter>
      <DiaryHistoryPage />
    </MemoryRouter>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe('DiaryHistoryPage (RF-47, HU #409)', () => {
  it('sin entradas invita a escribir y no ofrece filtros', () => {
    const html = pintar(listo(ESTADO_LISTA.VACIO, [], unica));

    expect(html).toContain(TEXTO_HISTORIAL.VACIO);
    expect(html.match(/href="\/app\/estudiante\/diario\/nueva"/g)).toHaveLength(
      1,
    );
    expect(html).not.toContain('Filtrar entradas');
  });

  it('sin coincidencias conserva los filtros y deja quitarlos', () => {
    const html = pintar(listo(ESTADO_LISTA.SIN_RESULTADOS, [], unica), {
      filtrosActivos: 2,
    });

    expect(html).toContain(TEXTO_HISTORIAL.SIN_RESULTADOS);
    expect(html).toContain('Quitar filtros');
    expect(html).toContain('2 activos');
  });

  it('una página inexistente muestra el texto del RF', () => {
    expect(pintar(listo(ESTADO_LISTA.FUERA_DE_RANGO))).toContain(
      TEXTO_HISTORIAL.FUERA_DE_RANGO,
    );
  });

  it('muestra fecha y hora de Colombia, etiqueta y nivel, sin interpretar HTML', () => {
    const html = pintar(listo(ESTADO_LISTA.LISTA, [entrada]));

    expect(html).toContain('28 de noviembre de 2026');
    expect(html).toContain('11:30');
    expect(html).toContain('Etiqueta antigua');
    expect(html).toContain('3 de 5');
    expect(html).toContain('&lt;b&gt;sin formato&lt;/b&gt;');
    expect(html).toContain('1 entrada. Página 1 de 2');
  });

  it('«No estoy seguro» aparece como etiqueta y no como número', () => {
    const html = pintar(
      listo(ESTADO_LISTA.LISTA, [{ ...entrada, nivel: null, noSeguro: true }]),
    );

    expect(html).toContain('No estoy seguro</dd>');
    expect(html).not.toContain('de 5');
  });

  it('no ofrece editar ni eliminar (RF-46)', () => {
    expect(pintar(listo(ESTADO_LISTA.LISTA, [entrada]))).not.toMatch(
      /editar|eliminar/i,
    );
  });

  it('sin estados no hay filtro de estado (A-096)', () => {
    const consulta = listo(ESTADO_LISTA.LISTA, [entrada]);

    expect(pintar(consulta)).not.toContain('historial-estado');
    expect(
      pintar(consulta, { estados: [{ codigo: 'NEUTRO', etiqueta: 'Neutro' }] }),
    ).toContain('historial-estado');
  });

  it('con rango inválido solo queda el error, visible aun plegado', () => {
    const html = pintar(listo(ESTADO_LISTA.LISTA, [entrada]), {
      rangoInvalido: true,
    });

    expect(html).toContain(TEXTO_HISTORIAL.RANGO_INVALIDO);
    expect(html).toContain('Revisa las fechas');
    expect(html).not.toContain('Entrada ficticia');
    expect(html).not.toContain('Siguiente');
  });

  it('un error no deja datos ni paginación y permite reintentar', () => {
    const html = pintar({
      estado: 'error',
      error: { mensaje: TEXTO_HISTORIAL.FALLO_CARGA, reintentable: true },
    });

    expect(html).toContain(TEXTO_HISTORIAL.FALLO_CARGA);
    expect(html).toContain('Reintentar');
    expect(html).not.toContain('Siguiente');
  });

  it('mientras carga, la paginación queda deshabilitada', () => {
    const html = pintar({ estado: 'cargando', pagina });

    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Siguiente/);
  });
});
