import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { ActiveAlertList } from '../../components/ActiveAlertList/index.js';
import { ConsumptionTrendBadge } from '../../components/ConsumptionTrendBadge/index.js';
import { ProfileIndicator } from '../../components/ProfileIndicator/index.js';
import { ParticipantTrackingProfilePage } from './ParticipantTrackingProfilePage.jsx';
import { PROFILE_STATUS } from './hooks/useParticipantTrackingProfile.js';

const hook = vi.hoisted(() => ({ value: null, args: null }));
const historyHook = vi.hoisted(() => ({ value: null, args: null }));

// Por defecto usa el hook real; cada prueba puede fijar un estado.
vi.mock('./hooks/useParticipantTrackingProfile.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useParticipantTrackingProfile: (args) => {
      hook.args = args;
      return hook.value ?? actual.useParticipantTrackingProfile(args);
    },
  };
});

// El historial (RF-129) también usa su hook real salvo que la prueba fije un estado.
vi.mock('./hooks/useAlertHistory.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAlertHistory: (args) => {
      historyHook.args = args;
      return historyHook.value ?? actual.useAlertHistory(args);
    },
  };
});

const CODE = 'P-7F3A91C2';

const PROFILE = Object.freeze({
  progressLevel: 'EN_AVANCE',
  completedUnits: 4,
  adherence: 0.41,
  daysWithRecord: 10,
  trend: 'REDUCCION',
  activeAlerts: [
    { id: 'a-1', type: 'CRAVING_ELEVADO', generatedAt: '2026-03-08T02:15:00Z', status: 'ACTIVA' },
    { id: 'a-2', type: 'INACTIVIDAD', generatedAt: '2026-03-05T07:30:00-05:00', status: 'ATENDIDA' },
  ],
  updatedAt: '2026-03-09T11:00:00Z',
});

const BASE = Object.freeze({
  cohort: { id: 'c-1', name: 'Cohorte de prueba' },
  code: CODE,
  profile: PROFILE,
  status: PROFILE_STATUS.READY,
  isLoading: false,
  isDemo: false,
  headingRef: { current: null },
  retry: vi.fn(),
});

const clean = (html) => html.replaceAll('<!-- -->', '');
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function render(changes, entry = `/app/administrativo/cohortes/c-1/seguimiento/${CODE}`) {
  hook.value = changes ? { ...BASE, ...changes } : null;
  return clean(renderToStaticMarkup(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante" element={<ParticipantTrackingProfilePage />} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe('Ficha individual: enlace al historial narrativo (M06, RF-119)', () => {
  it('pinta el enlace que le entrega el router con el código auténtico', () => {
    const renderNarrativeLink = vi.fn(() => <span>enlace narrativo</span>);
    hook.value = { ...BASE };

    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/c-1/${CODE}`]}>
        <Routes>
          <Route
            path="/:idCohorte/:codigoParticipante"
            element={<ParticipantTrackingProfilePage renderNarrativeLink={renderNarrativeLink} />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(html).toContain('enlace narrativo');
    expect(renderNarrativeLink).toHaveBeenCalledWith({ participantCode: CODE, authentic: true });
  });
});

afterEach(() => {
  hook.value = null;
  hook.args = null;
  historyHook.value = null;
  historyHook.args = null;
  vi.unstubAllEnvs();
});

describe('Ficha individual (RF-128): presentación', () => {
  it('avisa el estado de cálculo de nivel, adherencia y tendencia (RF-56)', () => {
    const text = textOf(render({
      profile: { ...PROFILE, states: { level: 'CALCULANDO', daysWithRecord: 'ERROR_CALCULO', trend: 'DESACTUALIZADO' } },
    }));

    expect(text).toContain('Calculando');
    expect(text).toContain('Error de cálculo');
    expect(text).toContain('Desactualizado');
  });

  it('cada estado lleva la fecha de su último cálculo correcto; la de adherencia sigue al estado mostrado', () => {
    const text = textOf(render({
      profile: {
        ...PROFILE,
        states: { level: 'CALCULANDO', daysWithRecord: 'ERROR_CALCULO', trend: 'DESACTUALIZADO' },
        calculatedAt: {
          level: '2026-12-18T15:00:00.000Z',
          daysWithRecord: '2026-12-17T15:00:00.000Z',
          adherence: '2026-12-01T15:00:00.000Z',
          trend: '2026-12-16T15:00:00.000Z',
        },
      },
    }));

    expect(text).toContain('Calculando Último cálculo correcto: 18 de dic de 2026, 10:00');
    expect(text).toContain('Error de cálculo Último cálculo correcto: 17 de dic de 2026, 10:00');
    expect(text).toContain('Desactualizado Último cálculo correcto: 16 de dic de 2026, 10:00');
    // Sin estado de adherencia, su fecha no acompaña a otro estado.
    expect(text).not.toContain('1 de dic de 2026');
  });

  it('pide la ficha con la cohorte y el código auténtico de la ruta, y vuelve al listado', () => {
    const html = render({});

    expect(hook.args).toEqual({ cohortId: 'c-1', participantCode: CODE });
    expect(html).toContain('href="/app/administrativo/cohortes/c-1/seguimiento"');
    expect(textOf(html)).toContain('Volver al seguimiento');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain('<main');
  });

  it('encabezado enfocable con el código seudonimizado y la cohorte', () => {
    const html = render({});

    expect(html).toMatch(new RegExp(`<h1[^>]*tabindex="-1"[^>]*>Ficha de seguimiento<span class="sr-only"> del participante</span><span[^>]*>${CODE}</span></h1>`));
    expect(textOf(html)).toContain('Cohorte «Cohorte de prueba».');
  });

  it('identifica la consulta como de solo lectura; en la API no hay aviso de demostración', () => {
    const text = textOf(render({}));

    expect(text).toContain('Información de solo lectura');
    expect(text).toContain('no pueden modificarse desde aquí');
    expect(text).not.toContain('demostración');
  });

  it('nivel de progreso como categoría, adherencia en %, tendencia, alertas activas con estado y fecha', () => {
    const html = render({});
    const text = textOf(html);

    expect(text).toMatch(/Nivel de progreso En avance 4 unidades completadas/);
    expect(text).toMatch(/Tasa de adherencia 41 % 10 días con registro/);
    expect(text).toMatch(/Tendencia de consumo Reducción/);
    expect(text).toMatch(/Alertas activas \(2\)/);
    expect(text).toMatch(/Craving elevado Estado de resolución: Activa/);
    expect(text).toMatch(/Inactividad Estado de resolución: Atendida/);
    expect(html).toContain('<time dateTime="2026-03-09T11:00:00Z">9 de mar de 2026, 06:00</time>');
  });

  it('no infiere un porcentaje a partir del nivel categórico', () => {
    expect(textOf(render({}))).not.toMatch(/En avance \d+ ?%|\d+ ?% de progreso/);
  });

  it('sin fecha de actualización lo indica', () => {
    expect(textOf(render({ profile: { ...PROFILE, updatedAt: null } }))).toContain('Fecha de actualización no disponible');
  });

  it('solo consulta: sin formularios ni campos; solo el botón de exportar y los enlaces de volver, sesiones y diario', () => {
    const html = render({});

    expect(html).not.toMatch(/<form|<input|<select|<textarea/);
    // RF-145: el único botón es la exportación CSV, que solo lee.
    const buttons = (html.match(/<button[\s\S]*?<\/button>/g) ?? []).filter((button) => !button.includes('role="tab"'));
    expect(buttons.map((button) => textOf(button).trim())).toEqual(['Exportar CSV del historial de seguimiento']);
    // Volver, sesiones del chat (RF-38) y consulta del diario (RF-48, RF-52): solo lectura.
    expect([...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
      expect.stringMatching(/\/seguimiento$/),
      expect.stringMatching(/\/chat\/participantes\/P-[0-9A-F]{8}\/sesiones$/),
      expect.stringMatching(/\/participantes\/P-[0-9A-F]{8}\/diario$/),
    ]);
    expect(textOf(html)).not.toMatch(/Editar|Eliminar|Marcar como atendida|Resolver|Descartar\b|Atender/);
  });

  it('no muestra datos personales, internos ni contenido de diario o chat', () => {
    const html = render({});

    expect(textOf(html)).not.toMatch(/@|demo-participante|uuid|seg-|diario del|craving \d/i);
    expect(html).not.toContain('a-1');
  });

  it('en la API las demás secciones se indican como no disponibles, sin ocultar el perfil', () => {
    const html = render({});

    expect(html).toContain('id="indicadores-principales"');
    expect(textOf(html)).toContain('Otras secciones aún no disponibles');
    expect(html).not.toMatch(/id="historial-alertas"|id="progresion-narrativa"/);
    expect(historyHook.args).toMatchObject({ enabled: false });
  });
});

describe('Indicadores, tendencias y alertas', () => {
  const indicator = (props) => clean(renderToStaticMarkup(<dl><ProfileIndicator label="Nivel de progreso" description="d" {...props} /></dl>));

  it('indicador con valor y detalle, y sin dato como no disponible (nunca 0)', () => {
    expect(textOf(indicator({ value: 'Inicial', detail: '0 unidades completadas' }))).toContain('Nivel de progreso Inicial 0 unidades completadas d');
    expect(textOf(indicator({ value: null }))).toContain('No disponible');
    expect(textOf(indicator({ value: '0 %' }))).toContain('0 %');
  });

  it('sin indicadores en el perfil: no disponibles', () => {
    const text = textOf(render({ profile: { ...PROFILE, progressLevel: null, completedUnits: null, adherence: null, daysWithRecord: null } }));

    expect(text).toMatch(/Nivel de progreso No disponible/);
    expect(text).toMatch(/Tasa de adherencia No disponible/);
    expect(text).not.toMatch(/0 %|unidades completadas|días con registro/);
  });

  it('nivel desconocido: no se muestra crudo', () => {
    const text = textOf(render({ profile: { ...PROFILE, progressLevel: 'EXPERTO' } }));

    expect(text).toContain('Nivel no reconocido');
    expect(text).not.toContain('EXPERTO');
  });

  it.each([
    ['REDUCCION', 'Reducción'],
    ['ESTABLE', 'Estable'],
    ['INCREMENTO', 'Incremento'],
    ['NO_CALCULADA', 'No calculada'],
  ])('tendencia %s: «%s», con ícono y tono neutro', (trend, label) => {
    const html = clean(renderToStaticMarkup(<ConsumptionTrendBadge trend={trend} />));

    expect(textOf(html).trim()).toBe(label);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).toContain('var(--surface-hover)');
    expect(html).not.toMatch(/success|danger|warning/);
  });

  it('una tendencia desconocida no se interpreta ni se muestra cruda; una ausente, como no disponible', () => {
    const unknown = textOf(clean(renderToStaticMarkup(<ConsumptionTrendBadge trend="ESTABILIZACION" />)));

    expect(unknown).toContain('Valor no reconocido');
    expect(unknown).not.toContain('ESTABILIZACION');
    expect(textOf(clean(renderToStaticMarkup(<ConsumptionTrendBadge trend={null} />)))).toContain('No disponible');
  });

  it('alertas activas con tipo, estado y fecha en hora de Colombia', () => {
    const html = clean(renderToStaticMarkup(<ActiveAlertList alerts={PROFILE.activeAlerts} />));

    expect(html.match(/<li/g)).toHaveLength(2);
    expect(textOf(html)).toContain('Craving elevado');
    expect(textOf(html)).toContain('Atendida');
    expect(html).toContain('<time dateTime="2026-03-08T02:15:00Z">7 de mar de 2026, 21:15</time>');
  });

  it('sin alertas, con tipo desconocido, sin fecha o no disponibles', () => {
    expect(textOf(clean(renderToStaticMarkup(<ActiveAlertList alerts={[]} />)))).toContain('Sin alertas activas');
    expect(textOf(clean(renderToStaticMarkup(<ActiveAlertList alerts={[{ type: 'OTRA', generatedAt: '2026-03-08' }]} />)))).toMatch(/Tipo no reconocido .*Fecha no disponible/);
    expect(textOf(clean(renderToStaticMarkup(<ActiveAlertList alerts={null} />)))).toContain('No disponible');
  });
});

describe('Estados de la ficha', () => {
  it('cargando: aviso accesible y sin datos', () => {
    const html = render({ isLoading: true, status: null, profile: null, code: null });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/role="status"[^>]*>Cargando la ficha de seguimiento/);
    expect(html).not.toContain('id="indicadores-principales"');
  });

  it('sin perfil (204): muestra el código y el aviso, sin indicadores', () => {
    const html = render({ status: PROFILE_STATUS.NO_PROFILE, profile: null });

    expect(textOf(html)).toContain(CODE);
    expect(html).toMatch(/role="status"[\s\S]*No existe perfil de seguimiento disponible para el participante consultado\./);
    expect(html).not.toContain('id="indicadores-principales"');
  });

  it.each([
    [PROFILE_STATUS.INVALID_CODE, 'El identificador del participante no es válido.', false],
    [PROFILE_STATUS.DENIED, 'No tiene permisos para consultar perfiles de seguimiento individuales.', false],
    [PROFILE_STATUS.NOT_FOUND, 'El participante seleccionado no existe.', false],
    [PROFILE_STATUS.COHORT_NOT_FOUND, 'La cohorte solicitada no existe en el sistema.', false],
    [PROFILE_STATUS.OUTSIDE_COHORT, 'El participante no es un miembro activo de esta cohorte.', false],
    [PROFILE_STATUS.INCONSISTENT, 'La información de seguimiento no corresponde al participante solicitado.', true],
    [PROFILE_STATUS.UNAVAILABLE, 'El módulo de seguimiento no se encuentra disponible en este momento.', true],
    [PROFILE_STATUS.ERROR, 'No fue posible cargar el perfil de seguimiento individual.', true],
  ])('%s: alerta, sin código, indicadores, exportación ni otras secciones', (status, message, retry) => {
    const html = render({ status, code: null, profile: null });

    expect(html).toMatch(/role="alert"/);
    expect(textOf(html)).toContain(message);
    expect(html).not.toMatch(new RegExp(`id="indicadores-principales"|<span[^>]*>${CODE}</span>|Exportar CSV|Otras secciones`));
    expect(html.includes('Reintentar')).toBe(retry);
  });

  it('demostración: la ficha real no se consulta y no hay ficha ficticia, historial ni exportación', () => {
    const html = render({ isDemo: true, status: PROFILE_STATUS.DEMO_UNAVAILABLE, code: null, profile: null, isLoading: false });
    const text = textOf(html);

    expect(text).toContain('No disponible en la demostración');
    expect(text).toContain('Las cohortes de la demostración son ficticias');
    expect(text).toContain('El historial de alertas solo funciona con cohortes reales');
    expect(html).not.toMatch(/id="indicadores-principales"|Reintentar|Exportar/);
  });

  it('sesión vencida (401): lleva al inicio de sesión sin pintar la ficha', () => {
    expect(render({ status: PROFILE_STATUS.SESSION_REQUIRED, code: null, profile: null })).toBe('');
  });

  it('con el hook real en la API: cargando, sin demostración ni datos', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_M08_DEMO', 'false');
    const html = render(null);

    expect(html).toContain('Cargando la ficha de seguimiento');
    expect(html).not.toMatch(/demostración|id="indicadores-principales"/);
  });

  it('con el hook real y VITE_M08_DEMO=true: aviso de no disponible, sin carga de la ficha real', () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_M08_DEMO', 'true');
    const html = render(null);

    expect(textOf(html)).toContain('No disponible en la demostración');
    expect(html).not.toMatch(/Cargando la ficha de seguimiento|id="indicadores-principales"/);
  });
});
