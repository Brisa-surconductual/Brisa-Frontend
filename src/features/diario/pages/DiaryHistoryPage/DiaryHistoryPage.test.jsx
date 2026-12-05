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
  etiquetaEstado: 'No estoy seguro',
  nivel: null,
  noSeguro: true,
  fechaHoraRegistro: '2026-11-29T04:30:00.000Z',
};
const pagina = {
  actual: 1,
  totalPaginas: 2,
  limit: 20,
  hayAnterior: false,
  haySiguiente: true,
};
const listo = (lista, items = []) => ({
  estado: 'listo',
  lista,
  items,
  pagina,
});

function pintar(consulta, { estados = [], ...extra } = {}) {
  useEstadosFiltro.mockReturnValue(estados);
  useDiaryHistoryPage.mockReturnValue({
    borrador: FILTROS_VACIOS,
    consulta,
    rangoInvalido: false,
    hayBorrador: false,
    ...extra,
  });
  return renderToStaticMarkup(
    <MemoryRouter>
      <DiaryHistoryPage />
    </MemoryRouter>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe('DiaryHistoryPage (RF-47)', () => {
  it.each([
    ESTADO_LISTA.VACIO,
    ESTADO_LISTA.SIN_RESULTADOS,
    ESTADO_LISTA.FUERA_DE_RANGO,
  ])('%s muestra el texto del RF', (lista) => {
    const html = pintar(listo(lista));

    expect(html).toContain(TEXTO_HISTORIAL[lista]);
    expect(html.match(/Nueva entrada/g)).toHaveLength(1);
  });

  it('la tarjeta distingue estado y deseo y no interpreta HTML', () => {
    const html = pintar(listo(ESTADO_LISTA.LISTA, [entrada]));

    expect(html).toContain('Estado emocional:</dt>');
    expect(html).toContain('Nivel de deseo de consumo:</dt>');
    expect(html.match(/>No estoy seguro<\/dd>/g)).toHaveLength(2);
    expect(html).toContain('&lt;b&gt;sin formato&lt;/b&gt;');
    expect(html).toContain('Página 1 de 2');
  });

  it('sin estados no hay filtro de estado ni aviso', () => {
    const consulta = listo(ESTADO_LISTA.LISTA, [entrada]);

    expect(pintar(consulta)).not.toContain('historial-estado');
    expect(
      pintar(consulta, { estados: [{ codigo: 'NEUTRO', etiqueta: 'Neutro' }] }),
    ).toContain('historial-estado');
  });

  it('con rango inválido solo queda el error, sin lista ni paginación', () => {
    const html = pintar(listo(ESTADO_LISTA.LISTA, [entrada]), {
      rangoInvalido: true,
    });

    expect(html).toContain(TEXTO_HISTORIAL.RANGO_INVALIDO);
    expect(html).not.toContain('Entrada ficticia');
    expect(html).not.toContain('Siguiente');
  });

  it('un error no deja datos ni paginación', () => {
    const html = pintar({
      estado: 'error',
      error: { mensaje: TEXTO_HISTORIAL.FALLO_CARGA, reintentable: true },
    });

    expect(html).toContain(TEXTO_HISTORIAL.FALLO_CARGA);
    expect(html).not.toContain('Siguiente');
  });

  it('mientras carga, la paginación queda deshabilitada', () => {
    const html = pintar({ estado: 'cargando', pagina });

    expect(html.match(/<button[^>]*disabled=""[^>]*>Siguiente/)).not.toBeNull();
  });
});
