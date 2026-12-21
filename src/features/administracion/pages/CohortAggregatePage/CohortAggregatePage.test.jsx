import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { toUnitOptions } from '../../services/aggregateFilters.js';
import { interpretBehavioralAggregate } from '../../services/behavioralAggregateResponse.js';
import {
  BEHAVIORAL_DATA,
  BEHAVIORAL_PENDING,
  BEHAVIORAL_STALE,
  BEHAVIORAL_UNAVAILABLE,
  COHORT_ID,
  FORBIDDEN_FIELDS,
  OTHER_COHORT_ID,
  SCHEDULE_UNITS,
  UNIT_IDS,
  behavioralNoFilterResults,
  behavioralResponse,
} from '../../test-utils/aggregateFixtures.js';
import { AGGREGATE_VIEW_STATUS as S } from '../../types/behavioralAggregate.js';
import { ALL_OPTION } from '../../types/aggregateFilters.js';
import { CohortAggregatePage } from './CohortAggregatePage.jsx';

const hook = vi.hoisted(() => ({ value: null, args: null }));

vi.mock('./hooks/useCohortAggregate.js', () => ({
  useCohortAggregate: (args) => {
    hook.args = args;
    return hook.value;
  },
}));

// Vista interpretada con el servicio real, a partir de una respuesta del
// contrato que incluye campos individuales prohibidos.
const interpreted = (response = behavioralResponse()) =>
  interpretBehavioralAggregate(
    {
      ...response,
      ...FORBIDDEN_FIELDS,
      datos: response.datos && { ...response.datos, ...FORBIDDEN_FIELDS },
    },
    COHORT_ID,
  );

const UNIT_OPTIONS = toUnitOptions(SCHEDULE_UNITS);

const BASE = Object.freeze({
  cohort: { id: COHORT_ID, name: 'Cohorte Primavera' },
  view: null,
  isLoading: false,
  isDemo: false,
  modality: ALL_OPTION,
  unitId: ALL_OPTION,
  unitOptions: UNIT_OPTIONS,
  unconfirmedFilters: [],
  setModality: vi.fn(),
  setUnit: vi.fn(),
  clearFilters: vi.fn(),
  retry: vi.fn(),
});

function render(changes = {}, cohortId = COHORT_ID) {
  hook.value = { ...BASE, ...changes };
  return renderToStaticMarkup(
    <MemoryRouter
      initialEntries={[
        `/app/administrativo/cohortes/${cohortId}/vista-agregada`,
      ]}
    >
      <Routes>
        <Route
          path="/app/administrativo/cohortes/:idCohorte/vista-agregada"
          element={<CohortAggregatePage />}
        />
      </Routes>
    </MemoryRouter>,
  ).replaceAll('<!-- -->', '');
}

const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

afterEach(() => {
  hook.value = null;
  hook.args = null;
});

describe('Vista agregada conductual (RF-132): presentación', () => {
  it('datos reales: cohorte, alertas, participación, adherencia y distribución', () => {
    const text = textOf(render({ view: interpreted() }));

    expect(text).toContain('Vista agregada conductual');
    expect(text).toContain('Cohorte consultada Cohorte Primavera');
    expect(text).toContain('Alertas de inactividad 1');
    expect(text).toContain('Alertas de craving elevado 2');
    expect(text).toContain('Participantes activos 5');
    expect(text).toMatch(/Inicial 2 .*Avanzado 2/);
    expect(text).toContain(
      'Datos agregados de la cohorte: no identifican a ningún participante.',
    );
    expect(text).toMatch(/Actualizado el 20 de dic/);
  });

  it('la adherencia (escala 0–100) se muestra como porcentaje con un decimal, sin multiplicar', () => {
    const view = interpreted(
      behavioralResponse({
        datos: { ...BEHAVIORAL_DATA, tasa_adherencia_promedio: 34 },
      }),
    );
    const text = textOf(render({ view }));

    expect(text).toMatch(/Adherencia promedio 34,0\s%/);
    expect(text).not.toContain('3400');
    expect(text).toContain('escala de 0 a 100 %');
  });

  it('los participantes sin participación son el dato del servidor, aparte de los niveles', () => {
    const view = interpreted(
      behavioralResponse({
        datos: { ...BEHAVIORAL_DATA, total_sin_participacion: 3 },
      }),
    );
    const html = render({ view });
    const text = textOf(html);

    // 5 activos − 4 en niveles sería 1: se muestra el 3 recibido.
    expect(text).toContain('Participantes sin participación 3');
    expect(html.indexOf('Participantes sin participación')).toBeLessThan(
      html.indexOf('Distribución por nivel de progreso'),
    );
  });

  it('las alertas pendientes van primero (usabilidad de RF-132)', () => {
    const html = render({ view: interpreted() });

    expect(html.indexOf('Alertas pendientes')).toBeLessThan(
      html.indexOf('Participación y adherencia'),
    );
    expect(html.indexOf('Participación y adherencia')).toBeLessThan(
      html.indexOf('Distribución por nivel de progreso'),
    );
  });

  it('distribución vacía: válida, sin niveles calculados', () => {
    const view = interpreted(
      behavioralResponse({
        datos: { ...BEHAVIORAL_DATA, distribucion_niveles_progreso: [] },
      }),
    );
    const text = textOf(render({ view }));

    expect(view.status).toBe(S.READY);
    expect(text).toContain('Sin niveles calculados');
    expect(text).toContain('Participantes activos 5');
  });

  it('un cero real se muestra como 0 y un dato ausente como «No disponible»', () => {
    const view = interpreted(
      behavioralResponse({
        datos: {
          ...BEHAVIORAL_DATA,
          alertas_inactividad_pendientes: 0,
          total_sin_participacion: 0,
          tasa_adherencia_promedio: null,
        },
      }),
    );
    const text = textOf(render({ view }));

    expect(text).toContain('Alertas de inactividad 0');
    expect(text).toContain('Participantes sin participación 0');
    expect(text).toContain('Adherencia promedio No disponible');
  });

  it('sin consolidar: estado funcional, sin error ni reintento, con el mensaje recibido', () => {
    const html = render({ view: interpreted(BEHAVIORAL_PENDING) });

    expect(html).toContain('Indicadores aún no consolidados');
    expect(html).toContain(BEHAVIORAL_PENDING.mensaje);
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('Reintentar');
    expect(html).not.toContain('Alertas pendientes');
  });

  it('copia desactualizada: marca, aviso con la última fecha y la última copia', () => {
    const html = render({ view: interpreted(BEHAVIORAL_STALE) });
    const text = textOf(html);

    expect(text).toContain('Desactualizado');
    expect(text).toContain('Modo degradado: datos desactualizados');
    expect(html).toContain('dateTime="2026-12-19T22:00:00.000Z"');
    expect(text).toMatch(/Adherencia promedio 34,0\s%/);
  });

  it('no disponible sin copia: sin datos y con reintento', () => {
    const html = render({ view: interpreted(BEHAVIORAL_UNAVAILABLE) });

    expect(html).toContain('Vista agregada no disponible');
    expect(html).toContain('Reintentar');
    expect(html).not.toContain('Alertas pendientes');
  });

  it('agregado suprimido: sin datos y sin mencionar ningún umbral', () => {
    const text = textOf(
      render({
        view: interpreted(
          behavioralResponse({
            estado: 'NO_DISPONIBLE',
            motivo_sin_datos: 'AGREGADO_SUPRIMIDO',
            datos: null,
          }),
        ),
      }),
    );

    expect(text).toContain('Vista no mostrada por privacidad');
    expect(text).not.toMatch(/menos de|N\s*<|cinco|\b5\b participantes/);
  });

  it.each([
    [S.INCONSISTENT, 'no corresponde a la cohorte solicitada'],
    [S.NOT_FOUND, 'Cohorte no encontrada'],
    [S.ERROR, 'No pudimos cargar la vista agregada'],
    [S.FILTER_ERROR, 'Filtro no válido'],
    [S.FORBIDDEN, 'Acceso no permitido'],
  ])('situación %s', (status, expected) => {
    expect(render({ view: { status, data: null } })).toContain(expected);
  });

  it('carga: anuncio accesible y sección ocupada', () => {
    const html = render({ isLoading: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Cargando la vista agregada...');
  });
});

describe('Vista agregada conductual (RF-132): filtros', () => {
  it('modalidad y unidad temporal del catálogo real, con «Todas» sin valor', () => {
    const html = render({ view: interpreted() });

    expect(html).toContain('Filtros de la consulta');
    expect(html).toContain('Todas las modalidades');
    expect(html).toContain('value="GRUPAL"');
    expect(html).toContain('value="PERSONALIZADA"');
    expect(html).toContain('Estado actual de la cohorte');
    UNIT_IDS.forEach((id) => expect(html).toContain(`value="${id}"`));
    expect(textOf(html)).toContain('El filtro por rango de fechas aún no está disponible.');
  });

  it('filtros aplicados: solo los que confirma el servidor, con el nombre de la unidad', () => {
    const view = interpreted(
      behavioralResponse({
        filtros_aplicados: {
          modalidad_terapeutica: 'GRUPAL',
          id_unidad_temporal: UNIT_IDS[1],
        },
        filtros_omitidos: [],
      }),
    );
    const text = textOf(
      render({ view, modality: 'GRUPAL', unitId: UNIT_IDS[1] }),
    );

    expect(text).toContain('Filtros aplicados');
    expect(text).toContain('Grupal');
    expect(text).toContain('2. Unidad 2');
    expect(text).not.toContain(UNIT_IDS[1]);
  });

  it('filtros omitidos: advertencia con el texto del servidor', () => {
    const view = interpreted(
      behavioralResponse({
        filtros_aplicados: {},
        filtros_omitidos: ['fecha_inicio'],
        advertencia: 'Algunos filtros no se aplicaron.',
      }),
    );
    const text = textOf(render({ view }));

    expect(text).toContain('Filtros no aplicados');
    expect(text).toContain('Algunos filtros no se aplicaron.');
  });

  it('filtros sin confirmar: se advierten y no se presentan como aplicados', () => {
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

  it('sin resultados para la combinación: mensaje del servidor, sin error', () => {
    const view = interpreted(
      behavioralNoFilterResults({ modalidad_terapeutica: 'PERSONALIZADA' }),
    );
    const html = render({ view, modality: 'PERSONALIZADA' });

    expect(view.status).toBe(S.NO_FILTER_RESULTS);
    expect(html).toContain('Sin resultados para los filtros');
    expect(html).toContain(
      'No se encontraron datos agregados para la combinación de filtros seleccionada.',
    );
    expect(html).not.toContain('role="alert"');
  });
});

describe('Vista agregada conductual (RF-132): demostración', () => {
  it('no ofrece filtros ni datos ficticios: indica que no está disponible', () => {
    const html = render({
      isDemo: true,
      unitOptions: null,
      view: { status: S.DEMO_UNAVAILABLE, data: null },
    });

    expect(html).toContain('No disponible en la demostración');
    expect(html).not.toContain('Filtros de la consulta');
    expect(html).not.toContain('Alertas pendientes');
    expect(html).not.toContain('Datos de demostración');
  });
});

describe('Vista agregada conductual (RF-132): privacidad', () => {
  it('no muestra identificadores individuales ni enlaza a fichas', () => {
    const html = render({ view: interpreted() });

    expect(html).not.toMatch(/PART-\d|example\.com|0000000000aa/);
    expect(html).not.toContain(FORBIDDEN_FIELDS.participantes[0].id_usuario);
    expect(html).not.toContain('/seguimiento/');
    expect(
      [...html.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
    ).toEqual([`/app/administrativo/cohortes/${COHORT_ID}`]);
  });
});

describe('Vista agregada conductual (RF-132): cohorte', () => {
  it('consulta la cohorte de la ruta y vuelve a ella', () => {
    const html = render(
      { cohort: { id: OTHER_COHORT_ID, name: 'Cohorte Otoño' } },
      OTHER_COHORT_ID,
    );

    expect(hook.args).toEqual({ cohortId: OTHER_COHORT_ID });
    expect(html).toContain(
      `href="/app/administrativo/cohortes/${OTHER_COHORT_ID}"`,
    );
  });
});
