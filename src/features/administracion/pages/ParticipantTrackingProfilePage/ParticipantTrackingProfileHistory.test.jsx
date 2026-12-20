import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AlertHistoryList } from '../../components/AlertHistoryList/index.js';
import { AlertResolutionBadge } from '../../components/AlertResolutionBadge/index.js';
import { ALERT_HISTORY_STATUS } from '../../types/participantTracking.js';
import { ParticipantTrackingProfilePage } from './ParticipantTrackingProfilePage.jsx';
import { PROFILE_STATUS } from './hooks/useParticipantTrackingProfile.js';

/*
 * Historial de alertas (RF-129) dentro de la ficha (RF-128). Ambos hooks
 * se sustituyen por estados fijos; el comportamiento de cada hook se
 * prueba por separado.
 */
const hooks = vi.hoisted(() => ({ profile: null, history: null, historyArgs: null }));

vi.mock('./hooks/useParticipantTrackingProfile.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useParticipantTrackingProfile: () => hooks.profile,
}));

vi.mock('./hooks/useAlertHistory.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useAlertHistory: (args) => {
    hooks.historyArgs = args;
    return hooks.history;
  },
}));

const ACTIVE = Object.freeze([
  { type: 'CRAVING_ELEVADO', generatedAt: '2026-03-07T21:15:00-05:00' },
]);

const HISTORY = Object.freeze([
  { type: 'CRAVING_ELEVADO', source: 'RF-63', generatedAt: '2026-02-10T21:00:00-05:00', status: 'RESUELTA', resolvedAt: null },
  { type: 'CRAVING_ELEVADO', source: 'RF-63', generatedAt: '2026-02-18T23:05:00-05:00', status: 'DESCARTADA', resolvedAt: '2026-02-19T09:10:00-05:00' },
  { type: 'INACTIVIDAD', source: 'RF-68', generatedAt: '2026-02-24T07:30:00-05:00', status: 'RESUELTA', resolvedAt: '2026-02-25T16:20:00-05:00' },
  { type: 'CRAVING_ELEVADO', source: 'RF-63', generatedAt: '2026-03-03T22:40:00-05:00', status: 'EN_REVISION', resolvedAt: null },
  { type: 'CRAVING_ELEVADO', source: 'RF-63', generatedAt: '2026-03-07T21:15:00-05:00', status: 'ACTIVA', resolvedAt: null },
]);

const PROFILE = Object.freeze({
  progressLevel: 'INICIAL',
  completedUnits: 1,
  adherence: 0.34,
  daysWithRecord: 8,
  trend: 'NO_CALCULADA',
  activeAlerts: ACTIVE,
  updatedAt: '2026-03-09T06:00:00-05:00',
});

const PROFILE_STATE = Object.freeze({
  cohort: { id: 'c-1', name: 'Cohorte de prueba' },
  code: 'X-1',
  profile: PROFILE,
  status: PROFILE_STATUS.READY,
  isLoading: false,
  isDemo: false,
  headingRef: { current: null },
  retry: vi.fn(),
});

const HISTORY_STATE = Object.freeze({
  alerts: HISTORY,
  status: ALERT_HISTORY_STATUS.READY,
  isLoading: false,
  hasSummaryMismatch: false,
  retry: vi.fn(),
});

const clean = (html) => html.replaceAll('<!-- -->', '');
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const sectionOf = (html) => html.slice(html.indexOf('aria-labelledby="historial-alertas"'));

function render(profile = {}, history = {}, search = '?pestana=alertas') {
  hooks.profile = { ...PROFILE_STATE, ...profile };
  hooks.history = { ...HISTORY_STATE, ...history };
  return clean(renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/app/administrativo/cohortes/c-1/seguimiento/PART-0001${search}`]}>
      <Routes>
        <Route path="/app/administrativo/cohortes/:idCohorte/seguimiento/:codigoParticipante" element={<ParticipantTrackingProfilePage />} />
      </Routes>
    </MemoryRouter>,
  ));
}

afterEach(() => {
  hooks.profile = null;
  hooks.history = null;
  hooks.historyArgs = null;
});

describe('Integración con la ficha (RF-128)', () => {
  it('añade la sección después de las alertas activas, con su propio encabezado', () => {
    const html = render();

    expect(html.indexOf('id="alertas-activas"')).toBeLessThan(html.indexOf('id="historial-alertas"'));
    expect(html).toMatch(/<h2 id="historial-alertas"[^>]*>.*Historial de alertas.*\(5\)/);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it('consulta el historial de la misma cohorte y referencia, con el resumen para compararlo', () => {
    render();

    expect(hooks.historyArgs).toEqual({ cohortId: 'c-1', code: 'PART-0001', enabled: true, activeAlerts: ACTIVE });
  });

  it('diferencia el resumen de activas del historial: este incluye resueltas, descartadas y en revisión', () => {
    const html = render();
    const summary = html.slice(html.indexOf('id="alertas-activas"'), html.indexOf('aria-labelledby="historial-alertas"'));

    expect(summary.match(/<li\b/g)).toHaveLength(1);
    expect(textOf(sectionOf(html))).toMatch(/Las alertas abiertas, que pueden figurar como «Activa» o «Pendiente», forman parte del resumen de alertas activas; las atendidas se conservan en el historial, pero dejan de contarse como activas\./);
    expect(sectionOf(html).match(/<li\b/g)).toHaveLength(5);
  });

  it('respeta el orden cronológico recibido', () => {
    const times = [...sectionOf(render()).matchAll(/<time dateTime="([^"]+)"/g)].map(([, value]) => value);

    expect(times.filter((value) => HISTORY.some(({ generatedAt }) => generatedAt === value))).toEqual(HISTORY.map(({ generatedAt }) => generatedAt));
  });

  it('participante sin perfil (204 de RF-128): la ficha confirmó el acceso y muestra su historial', () => {
    const html = render({ status: PROFILE_STATUS.NO_PROFILE, profile: null });

    expect(hooks.historyArgs).toMatchObject({ enabled: true, activeAlerts: null });
    expect(html).toContain('id="historial-alertas"');
  });

  it.each([
    ['cargando', { isLoading: true, status: null, profile: null, code: null }],
    ['denegada', { status: PROFILE_STATUS.DENIED, profile: null, code: null }],
    ['inexistente', { status: PROFILE_STATUS.NOT_FOUND, profile: null, code: null }],
    ['fuera de la cohorte', { status: PROFILE_STATUS.OUTSIDE_COHORT, profile: null, code: null }],
    ['inconsistente', { status: PROFILE_STATUS.INCONSISTENT, profile: null, code: null }],
  ])('ficha %s: no consulta el historial ni deja ningún registro visible', (_, profile) => {
    const html = render(profile);

    expect(hooks.historyArgs.enabled).toBe(false);
    expect(html).not.toMatch(/historial-alertas|Historial de alertas|En revisión|Descartada|RF-63/);
  });
});

describe('Pestañas y consulta diferida (RF-129)', () => {
  it('sin ?pestana=alertas no consulta el historial, aunque la ficha esté confirmada', () => {
    const html = render({}, {}, '');

    expect(hooks.historyArgs.enabled).toBe(false);
    expect(html).toContain('role="tablist"');
    expect(html).not.toContain('id="historial-alertas"');
  });

  it('con ?pestana=alertas consulta el historial con la ficha confirmada', () => {
    render({}, {}, '?pestana=alertas');

    expect(hooks.historyArgs.enabled).toBe(true);
  });

  it('un valor desconocido de ?pestana= abre «Seguimiento» y no consulta', () => {
    const html = render({}, {}, '?pestana=otra');

    expect(hooks.historyArgs.enabled).toBe(false);
    expect(html).toMatch(/id="ficha-pestana-seguimiento"[^>]*aria-selected="true"|aria-selected="true"[^>]*id="ficha-pestana-seguimiento"/);
  });

  it('con «Alertas» abierta el panel de seguimiento queda montado y oculto, y viceversa', () => {
    const alerts = render({}, {}, '?pestana=alertas');
    const tracking = render({}, {}, '');

    expect(alerts).toMatch(/id="ficha-panel-seguimiento"[^>]*hidden|hidden[^>]*id="ficha-panel-seguimiento"/);
    expect(alerts).not.toMatch(/id="ficha-panel-alertas"[^>]*hidden/);
    expect(tracking).toMatch(/id="ficha-panel-alertas"[^>]*hidden|hidden[^>]*id="ficha-panel-alertas"/);
    expect(tracking).toContain('id="alertas-activas"');
  });

  it('en la API real también consulta el historial con la ficha confirmada', () => {
    render({ isDemo: false });

    expect(hooks.historyArgs.enabled).toBe(true);
  });

  it.each([
    ['503', PROFILE_STATUS.UNAVAILABLE],
    ['500', PROFILE_STATUS.ERROR],
    ['desactualizada sin fecha', PROFILE_STATUS.STALE_UNDATED],
  ])('ficha %s: hay pestañas, pero «Alertas» no consulta y explica por qué (D5)', (_, status) => {
    const html = render({ status, profile: null, code: null });

    expect(html).toContain('role="tablist"');
    expect(hooks.historyArgs.enabled).toBe(false);
    expect(textOf(html)).toContain('El historial se consulta cuando la ficha esté disponible.');
    expect(html).not.toContain('id="historial-alertas"');
  });

  it.each([
    ['403', PROFILE_STATUS.DENIED],
    ['404', PROFILE_STATUS.NOT_FOUND],
    ['409', PROFILE_STATUS.INCONSISTENT],
    ['fuera de cohorte', PROFILE_STATUS.OUTSIDE_COHORT],
    ['cohorte inexistente', PROFILE_STATUS.COHORT_NOT_FOUND],
    ['código inválido', PROFILE_STATUS.INVALID_CODE],
  ])('ficha %s: solo el aviso, sin pestañas', (_, status) => {
    const html = render({ status, profile: null, code: null });

    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('role="tabpanel"');
    expect(hooks.historyArgs.enabled).toBe(false);
  });

  it('el historial pagina por el hook: controles solo si hay más de una página', () => {
    const page = { total: 45, offset: 0, limit: 20, count: 5 };
    const many = render({}, { page, goTo: () => {} });
    const one = render({}, { page: { total: 5, offset: 0, limit: 20, count: 5 } });

    expect(many).toContain('aria-label="Paginación del historial de alertas"');
    expect(textOf(many)).toMatch(/1–5 de 45 alertas · página 1 de 3/);
    expect(one).not.toContain('Paginación del historial de alertas');
  });

  it('el texto indica el orden de la más reciente a la más antigua', () => {
    expect(textOf(render())).toContain('de la más reciente a la más antigua');
  });
});

describe('Estados con el mensaje del backend (ADR-0004)', () => {
  const HINT = 'Para consultarla, solicita el permiso de acceso individual a la coordinación de psicología.';
  const failure = (status, codigo, mensaje) => ({ status, codigo, mensaje });
  const noProfile = { profile: null, code: null };

  it.each([
    ['503', PROFILE_STATUS.UNAVAILABLE, failure(503, 'M05_NO_DISPONIBLE', 'Texto 503 del backend.')],
    ['500', PROFILE_STATUS.ERROR, failure(500, 'ERROR_CONSULTA_SEGUIMIENTO', 'Texto 500 del backend.')],
    ['409', PROFILE_STATUS.INCONSISTENT, failure(409, 'INCONSISTENCIA_PARTICIPANTE', 'Texto 409 del backend.')],
    ['404', PROFILE_STATUS.NOT_FOUND, failure(404, 'PARTICIPANTE_NO_ENCONTRADO', 'Texto 404 del backend.')],
  ])('ficha %s: muestra el mensaje del backend y no el local', (_, status, failureOfProfile) => {
    const html = render({ status, ...noProfile, failure: failureOfProfile });

    expect(textOf(html)).toContain(failureOfProfile.mensaje);
  });

  it('ficha sin mensaje: usa el texto local', () => {
    const html = render({ status: PROFILE_STATUS.ERROR, ...noProfile, failure: failure(500, null, null) });

    expect(textOf(html)).toContain('No fue posible cargar el perfil de seguimiento individual.');
  });

  it('403 SIN_PERMISO_INDIVIDUAL: «Sin permiso», mensaje del backend y la línea de solicitud, sin enlace', () => {
    const html = render({ status: PROFILE_STATUS.DENIED, ...noProfile, failure: failure(403, 'SIN_PERMISO_INDIVIDUAL', 'Texto 403 del backend.') });

    expect(textOf(html)).toMatch(/Sin permiso/);
    expect(textOf(html)).toContain('Texto 403 del backend.');
    expect(textOf(html)).toContain(HINT);
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  it('403 sin codigo (rol): «Sin permiso» genérico, sin la línea de solicitud', () => {
    const html = render({ status: PROFILE_STATUS.DENIED, ...noProfile, failure: failure(403, null, null) });

    expect(textOf(html)).toMatch(/Sin permiso/);
    expect(textOf(html)).not.toContain(HINT);
  });

  it('409 de la ficha: solo el aviso, sin pestañas ni historial', () => {
    const html = render({ status: PROFILE_STATUS.INCONSISTENT, ...noProfile, failure: failure(409, 'INCONSISTENCIA_PARTICIPANTE', 'Texto 409.') });

    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain('id="historial-alertas"');
  });

  it.each([
    ['503', ALERT_HISTORY_STATUS.UNAVAILABLE, failure(503, 'M05_NO_DISPONIBLE', 'Texto 503 del historial.'), true],
    ['500', ALERT_HISTORY_STATUS.ERROR, failure(500, 'ERROR_CONSULTA_SEGUIMIENTO', 'Texto 500 del historial.'), true],
    ['409', ALERT_HISTORY_STATUS.INCONSISTENT, failure(409, 'INCONSISTENCIA_PARTICIPANTE', 'Texto 409 del historial.'), true],
    ['404', ALERT_HISTORY_STATUS.NOT_FOUND, failure(404, 'PARTICIPANTE_NO_ENCONTRADO', 'Texto 404 del historial.'), false],
  ])('historial %s: mensaje del backend en el panel, sin registros', (_, status, historyFailure, retry) => {
    const html = render({}, { status, alerts: null, failure: historyFailure });

    expect(textOf(sectionOf(html))).toContain(historyFailure.mensaje);
    expect(sectionOf(html)).not.toContain('<li');
    expect(sectionOf(html).includes('Reintentar historial')).toBe(retry);
  });

  it('historial 403 SIN_PERMISO_INDIVIDUAL: mensaje y línea de solicitud en el panel', () => {
    const html = render({}, { status: ALERT_HISTORY_STATUS.DENIED, alerts: null, failure: failure(403, 'SIN_PERMISO_INDIVIDUAL', 'Texto 403 del historial.') });

    expect(textOf(sectionOf(html))).toContain('Texto 403 del historial.');
    expect(textOf(sectionOf(html))).toContain(HINT);
  });

  it('historial 403 sin codigo: «Sin permiso» genérico, sin la línea', () => {
    const html = render({}, { status: ALERT_HISTORY_STATUS.DENIED, alerts: null, failure: failure(403, null, null) });

    expect(textOf(sectionOf(html))).toContain('Sin permiso');
    expect(textOf(sectionOf(html))).not.toContain(HINT);
  });
});

describe('Estados de la sección', () => {
  it('cargando: aviso accesible sin registros, y los indicadores siguen visibles', () => {
    const html = render({}, { isLoading: true, status: null, alerts: null });

    expect(sectionOf(html)).toContain('aria-busy="true"');
    expect(sectionOf(html)).toMatch(/role="status"[^>]*>Cargando el historial de alertas/);
    expect(sectionOf(html)).not.toMatch(/<li\b/);
    expect(html).toContain('id="indicadores-principales"');
  });

  it('sin alertas registradas (204): aviso propio, sin lista', () => {
    const section = sectionOf(render({}, { status: ALERT_HISTORY_STATUS.EMPTY, alerts: null }));

    expect(section).toMatch(/role="status"[\s\S]*El participante no cuenta con alertas registradas\./);
    expect(section).not.toMatch(/<ol|Reintentar/);
  });

  it.each([
    [ALERT_HISTORY_STATUS.DENIED, 'No tiene permisos para consultar el historial de alertas del participante.', false],
    [ALERT_HISTORY_STATUS.NOT_FOUND, 'El participante seleccionado no existe.', false],
    [ALERT_HISTORY_STATUS.COHORT_NOT_FOUND, 'La cohorte solicitada no existe en el sistema.', false],
    [ALERT_HISTORY_STATUS.OUTSIDE_COHORT, 'El participante ya no pertenece a esta cohorte.', false],
    [ALERT_HISTORY_STATUS.INCONSISTENT, 'El historial de alertas contiene información no asociada al participante solicitado.', true],
    [ALERT_HISTORY_STATUS.UNAVAILABLE, 'El módulo de seguimiento no se encuentra disponible en este momento.', true],
    [ALERT_HISTORY_STATUS.ERROR, 'No fue posible cargar el historial de alertas del participante.', true],
  ])('%s: alerta propia de la sección, sin registros, sin ocultar la ficha', (status, message, retry) => {
    const html = render({}, { status, alerts: null });
    const section = sectionOf(html);

    expect(section).toMatch(/role="alert"/);
    expect(textOf(section)).toContain(message);
    expect(section).not.toMatch(/<ol|RF-63|En revisión/);
    expect(section.includes('Reintentar historial')).toBe(retry);
    expect(html).toContain('id="indicadores-principales"');
    expect(html).toContain('X-1');
  });

  it('si el resumen y el historial difieren lo indica, sin corregir ninguno', () => {
    const html = render({}, { hasSummaryMismatch: true });

    expect(textOf(sectionOf(html))).toContain('El resumen y el historial no coinciden');
    expect(textOf(sectionOf(html))).toContain('Las alertas activas del resumen y las abiertas del historial, que pueden figurar como «Activa» o «Pendiente», son distintas.');
    expect(sectionOf(html).match(/<li\b/g)).toHaveLength(5);
    expect(html.slice(html.indexOf('id="alertas-activas"'), html.indexOf('aria-labelledby="historial-alertas"')).match(/<li\b/g)).toHaveLength(1);
  });

  it('solo consulta: sin botones, formularios ni enlaces nuevos; sin acciones sobre las alertas', () => {
    const html = render();

    expect(html).not.toMatch(/<form|<input|<select|<textarea/);
    // RF-145: el único botón es la exportación CSV, que solo lee.
    const buttons = (html.match(/<button[\s\S]*?<\/button>/g) ?? []).filter((button) => !button.includes('role="tab"'));
    expect(buttons.map((button) => textOf(button).trim())).toEqual(['Exportar CSV del historial de seguimiento']);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(textOf(html)).not.toMatch(/Marcar como atendida|Atender|Resolver|Descartar\b|Eliminar|Editar|Reabrir/);
  });

  it('no muestra datos personales, identificadores internos ni otros datos clínicos', () => {
    expect(render()).not.toMatch(/@|uuid|alertId|demo-participante|seg-|diario|chat|craving \d|nivel(?! de progreso)/i);
  });
});

describe('Registros del historial', () => {
  const list = (alerts) => clean(renderToStaticMarkup(<AlertHistoryList alerts={alerts} />));
  const alert = (changes) => ({ type: 'INACTIVIDAD', source: 'RF-68', generatedAt: '2026-02-24T07:30:00-05:00', status: 'RESUELTA', resolvedAt: null, ...changes });

  it('lista ordenada con tipo, estado, fecha de generación y fuente', () => {
    const html = list([alert({ type: 'CRAVING_ELEVADO', source: 'RF-63', status: 'ACTIVA' }), alert({})]);

    expect(html).toMatch(/^<ol/);
    expect(html.match(/<li\b/g)).toHaveLength(2);
    expect(html.match(/<h3/g)).toHaveLength(2);
    expect(textOf(html)).toMatch(/Craving elevado .*Activa .*Generada: 24 de feb de 2026, 07:30 .*Fuente: Detección de craving elevado/);
    expect(textOf(html)).toMatch(/Inactividad .*Resuelta .*Fuente: Detección de inactividad/);
    // El identificador del requerimiento no se presenta en lugar de la descripción.
    expect(textOf(html)).not.toMatch(/RF-\d+/);
  });

  it('la presentación no altera la fuente original de los datos', () => {
    const alerts = [alert({ source: 'RF-63' }), alert({})];

    list(alerts);

    expect(alerts.map(({ source }) => source)).toEqual(['RF-63', 'RF-68']);
  });

  it('fechas de generación y resolución en hora de Colombia', () => {
    const html = list([alert({ generatedAt: '2026-02-19T02:15:00Z', resolvedAt: '2026-02-25T21:20:00Z' })]);

    expect(html).toContain('<time dateTime="2026-02-19T02:15:00Z">18 de feb de 2026, 21:15</time>');
    expect(textOf(html)).toContain('Resolución: 25 de feb de 2026, 16:20');
  });

  it('fechas ausentes o inválidas: nunca se inventan', () => {
    expect(textOf(list([alert({ resolvedAt: null })]))).toContain('Resolución: No registrada');
    expect(textOf(list([alert({ status: 'DESCARTADA', resolvedAt: null })]))).toContain('Resolución: No registrada');
    expect(textOf(list([alert({ resolvedAt: 'fecha-invalida' })]))).toContain('Resolución: No disponible');
    expect(textOf(list([alert({ generatedAt: '2025-11-15 08:00' })]))).toContain('Generada: No disponible');
    expect(textOf(list([alert({ generatedAt: null })]))).toContain('Generada: No disponible');
    expect(list([alert({ status: 'ACTIVA' })])).not.toContain('Resolución');
    expect(list([alert({ status: 'EN_REVISION' })])).not.toContain('Resolución');
  });

  it('tipo, estado y fuente desconocidos se indican sin mostrar el valor técnico', () => {
    const text = textOf(list([alert({ type: 'RECAIDA', source: 'RF-99', status: 'ARCHIVADA' })]));

    expect(text).toContain('Tipo no reconocido');
    expect(text).toContain('Fuente: Fuente no reconocida');
    expect(text).not.toContain('RF-99');
    expect(text).toContain('Estado no reconocido');
    expect(text).not.toMatch(/RECAIDA|ARCHIVADA/);
    expect(textOf(list([alert({ type: null, source: null, status: null })]))).toMatch(/Tipo no disponible.*Estado no disponible.*Fuente no disponible/);
  });

  it.each([
    ['ACTIVA', 'Activa', 'warning'],
    ['EN_REVISION', 'En revisión', 'info'],
    ['RESUELTA', 'Resuelta', 'success'],
    ['DESCARTADA', 'Descartada', 'surface-hover'],
    ['ARCHIVADA', 'Estado no reconocido', 'surface-hover'],
  ])('estado %s: «%s» con texto e ícono, no solo color', (status, label, tone) => {
    const html = clean(renderToStaticMarkup(<AlertResolutionBadge status={status} />));

    expect(textOf(html).trim()).toBe(`Estado de resolución: ${label}`);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).toContain(`var(--${tone}`);
  });
});
