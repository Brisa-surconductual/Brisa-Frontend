import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { interpretCohortEvolution } from '../../services/cohortEvolutionResponse.js';
import {
  COHORT_ID,
  EVOLUTION_PENDING,
  FORBIDDEN_FIELDS,
  OTHER_COHORT_ID,
  SCHEDULE_UNITS,
  UNIT_IDS,
  evolutionResponse,
} from '../../test-utils/aggregateFixtures.js';
import { ALL_OPTION, EVOLUTION_SCOPE } from '../../types/aggregateFilters.js';
import { EVOLUTION_STATUS as S } from '../../types/cohortEvolution.js';
import { EVOLUTION_MESSAGE } from '../../utils/evolutionMessages.js';
import { CohortEvolutionPage } from './CohortEvolutionPage.jsx';

const hook = vi.hoisted(() => ({ value: null, args: null }));

vi.mock('./hooks/useCohortEvolution.js', () => ({
  useCohortEvolution: (args) => {
    hook.args = args;
    return hook.value;
  },
}));

// Vista interpretada con el servicio real, sobre la forma del backend y
// con campos individuales prohibidos añadidos.
const interpreted = (options) =>
  interpretCohortEvolution(
    { ...evolutionResponse(options), ...FORBIDDEN_FIELDS },
    SCHEDULE_UNITS,
    COHORT_ID,
  );

const BASE = Object.freeze({
  cohort: { id: COHORT_ID, name: 'Cohorte Primavera' },
  view: null,
  isLoading: false,
  isDemo: false,
  modality: ALL_OPTION,
  scope: EVOLUTION_SCOPE.ALL,
  unconfirmedFilters: [],
  setModality: vi.fn(),
  setScope: vi.fn(),
  clearFilters: vi.fn(),
  retry: vi.fn(),
});

function render(changes = {}, cohortId = COHORT_ID) {
  hook.value = { ...BASE, ...changes };
  return renderToStaticMarkup(
    <MemoryRouter
      initialEntries={[`/app/administrativo/cohortes/${cohortId}/evolucion`]}
    >
      <Routes>
        <Route
          path="/app/administrativo/cohortes/:idCohorte/evolucion"
          element={<CohortEvolutionPage />}
        />
      </Routes>
    </MemoryRouter>,
  ).replaceAll('<!-- -->', '');
}

const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// Fragmento de una sección por su encabezado.
const sectionOf = (html, id) => {
  const start = html.indexOf(`aria-labelledby="${id}-titulo"`);
  const end = html.indexOf('</section>', start);
  return html.slice(start, end);
};

afterEach(() => {
  hook.value = null;
  hook.args = null;
});

describe('Evolución temporal (RF-141): presentación', () => {
  it('tres gráficos en orden: adherencia, distribución de progreso y craving', () => {
    const html = render({ view: interpreted({ transcurridas: 4 }) });
    const order = [
      'Adherencia promedio',
      'Distribución por nivel de progreso',
      'Craving promedio',
    ].map((title) => html.indexOf(`${title}</h2>`));

    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('adherencia: un punto por unidad, en porcentaje y sin multiplicar', () => {
    const block = sectionOf(
      render({ view: interpreted({ transcurridas: 4 }) }),
      'evolucion-adherencia',
    );

    expect(block.match(/data-point/g)).toHaveLength(4);
    expect(textOf(block)).toContain('Unidad 1: 40,5 %');
    expect(textOf(block)).toContain('Unidad 4: 68,4 %');
    expect(textOf(block)).toContain('en porcentaje (0 a 100 %)');
    expect(textOf(block)).not.toContain('6840');
  });

  it('craving: gráfico propio con valores originales, sin porcentaje', () => {
    const block = sectionOf(
      render({ view: interpreted({ transcurridas: 4 }) }),
      'evolucion-craving',
    );

    expect(block.match(/data-point/g)).toHaveLength(4);
    expect(textOf(block)).toContain('Unidad 1: 6,25');
    expect(textOf(block)).not.toContain('%');
  });

  it('distribución: barras por nivel con la cantidad original, sin porcentajes', () => {
    const block = sectionOf(
      render({ view: interpreted({ transcurridas: 2 }) }),
      'evolucion-progreso',
    );

    expect(textOf(block)).toMatch(/Unidad 2: Inicial 2, En avance 1, Avanzado 1/);
    expect(textOf(block)).not.toMatch(/%|Total/);
  });

  it('unidades en el orden y con la etiqueta del catálogo, sin UUID', () => {
    const text = textOf(render({ view: interpreted({ transcurridas: 4 }) }));

    expect(text).toMatch(/Unidad 1 .*Unidad 2 .*Unidad 3 .*Unidad 4/);
    UNIT_IDS.forEach((id) => expect(text).not.toContain(id));
  });

  it('tabla accesible con la adherencia en porcentaje', () => {
    const html = render({ view: interpreted({ transcurridas: 4 }) });

    expect(html).toContain('<details');
    expect(textOf(html)).toMatch(/Unidad 4 68,4 %/);
  });

  it('fecha de actualización y eje por unidades, no por calendario', () => {
    const text = textOf(render({ view: interpreted() }));

    expect(text).toMatch(/Actualizado el 20 de dic/);
    expect(text).toContain('Eje horizontal: unidades del cronograma');
  });
});

describe('Evolución temporal (RF-141): vacíos y ceros', () => {
  it('la unidad sin datos conserva su posición, se marca y no se une con línea', () => {
    const html = render({ view: interpreted({ transcurridas: 4, gaps: [1] }) });
    const block = sectionOf(html, 'evolucion-adherencia');

    expect(textOf(html)).toContain(EVOLUTION_MESSAGE.GAPS);
    expect(block.match(/data-point/g)).toHaveLength(3);
    // 4 unidades con la 2 vacía: solo se unen 3-4.
    expect(block.match(/data-segment/g)).toHaveLength(1);
    expect(block.match(/data-gap/g)).toHaveLength(1);
    expect(textOf(block)).toContain('Unidad 2: Sin datos');
  });

  it('una distribución vacía se muestra «Sin datos», no como ceros', () => {
    const block = sectionOf(
      render({ view: interpreted({ transcurridas: 3, gaps: [2] }) }),
      'evolucion-progreso',
    );

    expect(block.match(/data-gap/g)).toHaveLength(1);
    expect(textOf(block)).toContain('Unidad 3: Sin datos');
  });
});

describe('Evolución temporal (RF-141): alcance de unidades', () => {
  it('solo la última unidad: una unidad válida, con su etiqueta y sin «insuficiente»', () => {
    const view = interpreted({
      transcurridas: 3,
      filters: { incluir_historicas: false },
    });
    const html = render({ view, scope: EVOLUTION_SCOPE.LATEST });
    const text = textOf(html);

    expect(view.status).toBe(S.READY);
    expect(text).toContain('Solo la última unidad transcurrida');
    expect(text).toContain(EVOLUTION_MESSAGE.LATEST_ONLY);
    expect(text).toContain('Unidad 3');
    expect(text).not.toContain(EVOLUTION_MESSAGE.INSUFFICIENT_UNITS);
    expect(text).toContain(
      'Unidades consultadas: Solo la última unidad transcurrida',
    );
  });

  it('el selector ofrece todas (predeterminado) o solo la última', () => {
    const html = render({ view: interpreted() });

    expect(html).toContain('Todas las unidades transcurridas');
    expect(html).toContain(`value="${EVOLUTION_SCOPE.LATEST}"`);
    expect(html).toContain('Todas las modalidades');
    expect(html).not.toContain('Estado actual de la cohorte');
  });

  it('modalidad aplicada por el servidor', () => {
    const view = interpreted({
      filters: { modalidad_terapeutica: 'PERSONALIZADA' },
    });
    const text = textOf(render({ view, modality: 'PERSONALIZADA' }));

    expect(text).toContain('Filtros aplicados');
    expect(text).toContain('Personalizada');
  });

  it('filtros sin confirmar: se advierten', () => {
    const text = textOf(
      render({
        view: interpreted(),
        modality: 'GRUPAL',
        unconfirmedFilters: ['modalidad_terapeutica'],
      }),
    );

    expect(text).toContain('Filtros sin confirmar');
    expect(text).not.toContain('Filtros aplicados');
  });
});

describe('Evolución temporal (RF-141): estados', () => {
  it('pendiente: estado propio con el mensaje del servidor, sin reintento', () => {
    const view = interpretCohortEvolution(EVOLUTION_PENDING, [], COHORT_ID);
    const html = render({ view });

    expect(view.status).toBe(S.PENDING);
    expect(html).toContain('Evolución pendiente de consolidación');
    expect(html).toContain(EVOLUTION_PENDING.mensaje);
    expect(html).not.toContain('Reintentar');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('data-point');
  });

  it('una unidad sin el filtro de alcance: insuficiente, con el mensaje del servidor', () => {
    const view = interpreted({ transcurridas: 1 });
    const html = render({ view });

    expect(view.status).toBe(S.INSUFFICIENT_UNITS);
    expect(html).toContain(EVOLUTION_MESSAGE.INSUFFICIENT_UNITS);
    expect(html).not.toContain('data-point');
  });

  it.each([
    [S.NOT_FOUND, EVOLUTION_MESSAGE.NOT_FOUND, true],
    [S.FORBIDDEN, EVOLUTION_MESSAGE.FORBIDDEN, true],
    [S.UNAVAILABLE, EVOLUTION_MESSAGE.UNAVAILABLE, true],
    [S.ERROR, EVOLUTION_MESSAGE.ERROR, true],
    [S.FILTER_ERROR, EVOLUTION_MESSAGE.FILTER_ERROR, true],
  ])('%s: mensaje y ningún gráfico', (status, message, isAlert) => {
    const html = render({ view: { status, units: [] } });

    expect(html).toContain(message);
    expect(html).not.toContain('data-point');
    expect(html.includes('role="alert"')).toBe(isAlert);
  });

  it('503 del seguimiento: se puede reintentar, sin serie de respaldo', () => {
    const html = render({ view: { status: S.UNAVAILABLE, units: [] } });

    expect(html).toContain('Reintentar');
    expect(html).not.toContain('data-point');
    expect(html).not.toContain('Desactualizado');
  });

  it('filtros sin resultados: mensaje y sin gráficos', () => {
    const html = render({ view: { status: S.NO_FILTER_RESULTS, units: [] } });

    expect(html).toContain(EVOLUTION_MESSAGE.NO_FILTER_RESULTS);
    expect(html).not.toContain('data-point');
  });

  it('sin datos en ninguna unidad: estado funcional', () => {
    const html = render({ view: { status: S.NO_DATA, units: [] } });

    expect(html).toContain('Sin datos consolidados');
    expect(html).not.toContain('role="alert"');
  });

  it('carga sin mostrar indicadores previos', () => {
    const html = render({ isLoading: true, view: interpreted() });

    expect(html).toContain('Cargando la evolución temporal...');
    expect(html).not.toContain('data-point');
  });

  it('demostración: sin filtros ni series, indica que no está disponible', () => {
    const html = render({
      isDemo: true,
      view: { status: S.DEMO_UNAVAILABLE, units: [] },
    });

    expect(html).toContain('No disponible en la demostración');
    expect(html).toContain(EVOLUTION_MESSAGE.DEMO_UNAVAILABLE);
    expect(html).not.toContain('Filtros de la consulta');
    expect(html).not.toContain('data-point');
  });
});

describe('Evolución temporal (RF-141): privacidad, accesibilidad y navegación', () => {
  it('no muestra datos individuales', () => {
    const html = render({ view: interpreted() });

    expect(html).not.toContain(FORBIDDEN_FIELDS.participantes[0].id_usuario);
    expect(html).not.toMatch(/PART-\d|example\.com/);
    expect(
      [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
    ).toEqual([`/app/administrativo/cohortes/${COHORT_ID}`]);
  });

  it('el desplazamiento horizontal queda dentro del área gráfica', () => {
    const html = render({ view: interpreted() });

    expect(
      html.match(/overflow-x-auto overflow-y-hidden/g).length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('animaciones solo de entrada y desactivadas con movimiento reducido', () => {
    const html = render({ view: interpreted() });
    const animated = [...html.matchAll(/class="([^"]*starting:[^"]*)"/g)];

    expect(animated.length).toBeGreaterThan(0);
    for (const [, className] of animated) {
      expect(className).toContain('motion-reduce:transition-none');
    }
  });

  it('consulta la cohorte de la ruta', () => {
    render({}, OTHER_COHORT_ID);
    expect(hook.args).toEqual({ cohortId: OTHER_COHORT_ID });
  });
});
