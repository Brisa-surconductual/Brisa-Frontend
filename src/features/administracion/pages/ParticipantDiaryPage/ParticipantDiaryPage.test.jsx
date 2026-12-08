import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { interpretParticipantDiary } from '../../services/participantDiary.js';
import { DIARY_QUERY_STATUS as S } from '../../types/participantDiary.js';

import { ParticipantDiaryPage } from './ParticipantDiaryPage.jsx';

const hook = vi.hoisted(() => ({ value: null, args: null }));

// Cada prueba fija el estado del hook: ninguna petición HTTP.
vi.mock('./hooks/useParticipantDiaryPage.js', () => ({
  useParticipantDiaryPage: (args) => {
    hook.args = args;
    return hook.value;
  },
}));

/*
 * Datos sintéticos (ningún texto proviene de un diario real).
 */
const CODE = 'P-1A2B3C4D';
const STUDENT_ID = '0aa349a2-dbea-4d21-b29b-d0bd018ce675';
const ROUTE = '/app/administrativo/participantes/:codigoParticipante/diario';
const NO_FILTERS = Object.freeze({ startDate: '', endDate: '', emotionCode: '' });

const RAW_TEXT = 'Primera línea <script>alert(1)</script>\nSegunda línea & "comillas"';

function pageOf(items, { total = items.length, offset = 0 } = {}) {
  const result = interpretParticipantDiary(
    { codigo_participante: CODE, items, total, offset, limit: 20 },
    { code: CODE, offset, limit: 20 },
  );
  if (!result.ok) throw new Error('página de prueba inválida');
  return result.page;
}

const ITEMS = [
  {
    id_entrada: '5b0e8c1a-7d2f-4e63-9a1b-000000000001',
    estado_emocional: 'Ansioso',
    codigo_estado: 'ANSIOSO',
    nivel_deseo_consumo: 3,
    deseo_no_seguro: false,
    // 4:30 a. m. UTC del 8 de diciembre = 11:30 p. m. del 7 de diciembre en Colombia.
    fecha_hora_registro: '2026-12-08T04:30:00.000Z',
    contenido_texto: RAW_TEXT,
    conteo_palabras: 8,
  },
  {
    id_entrada: '5b0e8c1a-7d2f-4e63-9a1b-000000000002',
    estado_emocional: 'No estoy seguro',
    codigo_estado: 'NO_SEGURO',
    nivel_deseo_consumo: null,
    deseo_no_seguro: true,
    fecha_hora_registro: '2026-12-07T15:00:00.000Z',
    contenido_texto: 'Una',
    conteo_palabras: 1,
  },
];

const state = (changes = {}) => ({
  code: CODE,
  status: S.READY,
  page: pageOf(ITEMS),
  error: null,
  isLoading: false,
  draft: NO_FILTERS,
  draftErrors: {},
  appliedFilters: NO_FILTERS,
  pageNumber: 1,
  knownTotal: ITEMS.length,
  headingRef: { current: null },
  changeDraft: vi.fn(),
  applyFilters: vi.fn(),
  clearFilters: vi.fn(),
  goToPage: vi.fn(),
  retry: vi.fn(),
  ...changes,
});

const failed = (status, message = '', canRetry = false) =>
  state({ status, page: null, error: { status, message, canRetry } });

function renderPage(value, { path = `/app/administrativo/participantes/${CODE}/diario`, from } = {}) {
  hook.value = value;
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[{ pathname: path, state: from ? { from } : null }]}>
      <Routes>
        <Route path={ROUTE} element={<ParticipantDiaryPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const count = (html, fragment) => html.split(fragment).length - 1;
const tags = (html, tag) => count(html, `<${tag}`);

afterEach(() => {
  hook.value = null;
  hook.args = null;
});

describe('ParticipantDiaryPage (RF-48, RF-52)', () => {
  it('pasa al hook el código tal como llega en la ruta (lo valida el hook)', () => {
    renderPage(state(), { path: '/app/administrativo/participantes/p-1a2b3c4d/diario' });
    expect(hook.args).toEqual({ participantCode: 'p-1a2b3c4d' });
  });

  it('muestra encabezado, código seudonimizado, aviso de solo lectura y explicación', () => {
    const html = renderPage(state());

    expect(html).toContain('Diario del participante');
    expect(html).toContain(CODE);
    expect(html).toContain('Información de solo lectura');
    expect(html).toContain('Historial disponible para usuarios autorizados');
    expect(html).toContain('bitácora de auditoría');
  });

  it('presenta cada entrada íntegra y como texto, nunca como HTML', () => {
    const html = renderPage(state());
    const escaped = 'Primera línea &lt;script&gt;alert(1)&lt;/script&gt;\nSegunda línea &amp; &quot;comillas&quot;';

    // Tabla (pantallas anchas) y tarjeta (estrechas): el mismo texto completo.
    expect(count(html, escaped)).toBe(2);
    expect(html).not.toContain('<script>');
    expect(html).toContain('whitespace-pre-wrap');
  });

  it('muestra fecha y hora de Colombia, estado, deseo y palabras', () => {
    const html = renderPage(state());

    expect(html).toMatch(/7 de dic\.? de 2026,? 23:30/);
    expect(html).not.toMatch(/8 de dic\.? de 2026/);
    expect(html).toContain('Fecha y hora (Colombia)');
    expect(html).toContain('dateTime="2026-12-08T04:30:00.000Z"');
    expect(html).toContain('Ansioso');
    expect(html).toContain('3 de 5');
    expect(html).toContain('No estoy seguro');
    expect(html).toContain('8 palabras');
    expect(html).toContain('1 palabra<');
  });

  it('tabla accesible en pantallas anchas y tarjetas en las estrechas', () => {
    const html = renderPage(state());

    expect(html).toContain('<div class="hidden lg:block">');
    expect(html).toMatch(/<ul class="[^"]*lg:hidden/);
    expect(html).toContain('<caption class="sr-only">');
    expect(count(html, 'scope="col"')).toBe(4);
    expect(count(html, 'scope="row"')).toBe(2);
    expect(html).toContain('[overflow-wrap:anywhere]');
  });

  it('no expone identidad ni identificadores internos', () => {
    const html = renderPage(state());

    for (const forbidden of [STUDENT_ID, 'id_usuario', 'correo', '@', 'documento', 'nombre']) {
      expect(html).not.toContain(forbidden);
    }
  });

  it('solo lectura: sin acciones de edición, eliminación, exportación ni descarga', () => {
    const html = renderPage(state());

    expect(tags(html, 'textarea')).toBe(0);
    expect(tags(html, 'select')).toBe(0);
    expect(tags(html, 'form')).toBe(1);
    // Solo los dos botones de filtros; ningún botón por entrada.
    expect(tags(html, 'button')).toBe(2);
    expect(html).not.toMatch(/Editar|Eliminar|Borrar|Exportar|Descargar|CSV/);
    expect(html).not.toContain('download');
  });

  it('los filtros tienen etiquetas, se aplican y se limpian con botones explícitos', () => {
    const html = renderPage(state());

    expect(html).toContain('for="diario-fecha-inicio"');
    expect(html).toContain('for="diario-fecha-fin"');
    expect(html).toContain('for="diario-codigo-estado"');
    expect(html).toContain('type="date"');
    expect(html).toContain('Aplicar filtros');
    expect(html).toContain('Limpiar filtros');
    expect(html).toContain('no hay un listado de estados disponible');
  });

  it('muestra los errores de validación de los filtros junto a su campo', () => {
    const html = renderPage(state({ draftErrors: { endDate: 'La fecha final no puede ser anterior a la inicial.' } }));

    expect(html).toContain('La fecha final no puede ser anterior a la inicial.');
    expect(html).toContain('aria-invalid="true"');
  });

  describe('paginación', () => {
    it('una sola página: total, sin barra de paginación', () => {
      const html = renderPage(state());

      expect(html).toContain('2 resultados');
      expect(html).not.toContain('Paginación del diario');
    });

    it('varias páginas: rango, página actual, total de páginas y controles', () => {
      const items = Array.from({ length: 20 }, (_, i) => ({
        ...ITEMS[1],
        id_entrada: `e-${i}`,
        fecha_hora_registro: new Date(Date.UTC(2026, 11, 7) - i * 60_000).toISOString(),
      }));
      const html = renderPage(state({ page: pageOf(items, { total: 45, offset: 20 }), pageNumber: 2, knownTotal: 45 }));

      expect(html).toContain('aria-label="Paginación del diario"');
      expect(html).toContain('21–40 de 45 entradas · página 2 de 3');
      expect(html).toContain('45 resultados');
      expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>.*?Anterior/);
    });

    it('última página incompleta: «Siguiente» deshabilitado', () => {
      const html = renderPage(
        state({ page: pageOf([ITEMS[1]], { total: 41, offset: 40 }), pageNumber: 3, knownTotal: 41 }),
      );

      expect(html).toContain('41–41 de 41 entradas · página 3 de 3');
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*>(?:(?!<\/button>).)*Siguiente/);
    });

    it('durante la carga de otra página: sin entradas y con los controles deshabilitados', () => {
      const html = renderPage(state({ status: S.LOADING, page: null, isLoading: true, pageNumber: 2, knownTotal: 45 }));

      expect(html).toContain('aria-busy="true"');
      expect(html).toContain('21–40 de 45 entradas · página 2 de 3');
      expect(html).not.toContain('Ansioso');
      expect(html).not.toContain(RAW_TEXT.slice(0, 13));
      expect(count(html, 'disabled=""')).toBe(4);
    });
  });

  it('carga inicial: sin entradas, con aviso accesible y filtros deshabilitados', () => {
    const html = renderPage(state({ status: S.LOADING, page: null, isLoading: true, knownTotal: null }));

    expect(html).toContain('Cargando las entradas del diario');
    expect(html).not.toContain('Paginación del diario');
    expect(count(html, 'disabled=""')).toBe(2);
  });

  it('diario vacío y filtros sin resultados se distinguen', () => {
    const empty = renderPage(state({ page: pageOf([]), knownTotal: 0 }));
    const filtered = renderPage(
      state({ page: pageOf([]), knownTotal: 0, appliedFilters: { ...NO_FILTERS, emotionCode: 'TRISTE' } }),
    );

    expect(empty).toContain('Sin entradas');
    expect(empty).not.toContain('Sin resultados');
    expect(filtered).toContain('Sin resultados');
    expect(filtered).not.toContain('Sin entradas');
  });

  it.each([
    [S.INVALID_REQUEST, 'Los parámetros de la consulta del diario no son válidos.', false, true],
    [S.DENIED, 'No tiene permiso para consultar esta información.', false, false],
    [S.NOT_AVAILABLE, 'El participante no está disponible.', false, false],
    [S.AUDIT_FAILURE, 'No fue posible registrar la acción en la bitácora de auditoría.', true, true],
    [S.UNAVAILABLE, 'No fue posible consultar el diario en este momento.', true, true],
  ])('%s: mensaje del backend, sin entradas', (status, message, canRetry, filters) => {
    const html = renderPage(failed(status, message, canRetry));

    expect(html).toContain('role="alert"');
    expect(html).toContain(message);
    expect(html).not.toContain('Ansioso');
    expect(html).not.toContain('<table');
    expect(html.includes('Reintentar')).toBe(canRetry);
    expect(html.includes('Aplicar filtros')).toBe(filters);
  });

  it('404: aviso genérico que no revela si el participante existe o revocó el consentimiento', () => {
    const html = renderPage(failed(S.NOT_AVAILABLE, 'El participante no está disponible.'));

    expect(html).toContain('Participante no disponible');
    expect(html).not.toMatch(/consentimiento|no existe|inexistente|revoc/i);
  });

  it('500 de auditoría: no se confunde con un diario vacío', () => {
    const html = renderPage(failed(S.AUDIT_FAILURE, '', true));

    expect(html).toContain('Consulta no registrada');
    expect(html).toContain('no se muestra ninguna entrada');
    expect(html).not.toContain('Sin entradas');
    expect(html).not.toContain('Sin resultados');
    expect(html).not.toContain('resultados');
  });

  it.each([
    [S.CONNECTION_ERROR, 'Sin conexión', 'No hay conexión'],
    [S.INVALID_RESPONSE, 'Respuesta no válida', 'no se muestra información parcial'],
  ])('%s: aviso propio del cliente con reintento manual', (status, title, text) => {
    const html = renderPage(failed(status, 'texto que no se usa', true));

    expect(html).toContain(title);
    expect(html).toContain(text);
    expect(html).not.toContain('texto que no se usa');
    expect(html).toContain('Reintentar');
  });

  it('otro error del servidor: su mensaje o, sin él, el texto de respaldo', () => {
    expect(renderPage(failed(S.SERVER_ERROR, 'Mensaje del backend.', true))).toContain('Mensaje del backend.');
    expect(renderPage(failed(S.SERVER_ERROR, '', true))).toContain('error inesperado');
  });

  it('401: no muestra la consulta (redirige al inicio de sesión)', () => {
    const html = renderPage(failed(S.UNAUTHENTICATED));

    expect(html).not.toContain('Diario del participante');
  });

  it('código inválido: aviso, sin filtros ni consulta', () => {
    const html = renderPage(
      state({ code: null, status: S.INVALID_ROUTE, page: null, knownTotal: null }),
      { path: '/app/administrativo/participantes/seg-0001/diario' },
    );

    expect(html).toContain('Código de participante no válido');
    expect(html).not.toContain('Aplicar filtros');
    expect(html).not.toContain('seg-0001');
  });

  it('«Volver» solo a rutas administrativas internas', () => {
    expect(renderPage(state())).toContain('Volver a cohortes');
    expect(renderPage(state(), { from: '/app/administrativo/cohortes/c-1/seguimiento/P-1A2B3C4D' })).toContain(
      'href="/app/administrativo/cohortes/c-1/seguimiento/P-1A2B3C4D"',
    );
    expect(renderPage(state(), { from: 'https://malicioso.example' })).not.toContain('malicioso');
    expect(renderPage(state(), { from: '//malicioso.example' })).not.toContain('malicioso');
  });

  it('el encabezado recibe el foco programático y es un h1 único', () => {
    const html = renderPage(state());

    expect(tags(html, 'h1')).toBe(1);
    expect(html).toMatch(/<h1[^>]*tabindex="-1"/);
  });
});
