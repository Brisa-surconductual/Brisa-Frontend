import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  classifyLoadError,
  classifySaveError,
  createEntry,
  interpretThresholds,
  isDraftDirty,
  needsReload,
  validateDraft,
} from '../../services/thresholdSettings.js';
import {
  THRESHOLD_BY_TYPE,
  THRESHOLD_LOAD_STATUS as L,
  THRESHOLD_PARAMETERS,
  THRESHOLD_SAVE_RESULT as R,
} from '../../types/thresholdSettings.js';
import { thresholdsResponse } from '../../utils/thresholdSettingsTestData.js';

import { ThresholdSettingsPage } from './ThresholdSettingsPage.jsx';

const state = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useThresholdSettingsPage.js', () => ({
  useThresholdSettingsPage: () => state.value,
}));

afterEach(() => {
  state.value = null;
});

const clean = (html) => html.replaceAll('<!-- -->', '');
const textOf = (html) => clean(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const httpError = (status, data = {}) => toApiError({ response: { status, data } });

// Mismo modelo de vista que entrega el hook.
function view(entry, changes = {}) {
  const merged = { ...entry, ...changes };
  const parameter = THRESHOLD_BY_TYPE[merged.type];
  const validation = validateDraft(parameter, merged.draft, merged.original);
  return {
    ...merged,
    parameter,
    dirty: isDraftDirty(merged),
    blocked: needsReload(merged),
    errors: merged.attempted && !validation.ok ? validation.errors : {},
    justificationError: '',
  };
}

function items(changes = {}, data = thresholdsResponse()) {
  return interpretThresholds(data).items.map((fresh) => view(createEntry(fresh), changes[fresh.type]));
}

const BASE = Object.freeze({
  status: L.READY,
  error: null,
  isLoading: false,
  savingType: null,
  isBusy: false,
  headingRef: { current: null },
  reload: vi.fn(),
  changeDraft: vi.fn(),
  changeJustification: vi.fn(),
  reset: vi.fn(),
  save: vi.fn(),
});

function render(changes = {}) {
  const list = changes.items ?? items();
  state.value = { ...BASE, items: list, hasEntries: list.length > 0, ...changes };
  return clean(renderToStaticMarkup(
    <MemoryRouter initialEntries={['/app/administrativo/configuracion/umbrales']}>
      <Routes>
        <Route path="/login" element={<p>Pantalla de inicio de sesión</p>} />
        <Route path="*" element={<ThresholdSettingsPage />} />
      </Routes>
    </MemoryRouter>,
  ));
}

// Fragmento de la tarjeta de un parámetro.
function card(html, type) {
  const id = `umbral-${type.toLowerCase().replaceAll('_', '-')}-titulo`;
  const start = html.lastIndexOf('<article', html.indexOf(`id="${id}"`));
  return html.slice(start, html.indexOf('</article>', start));
}

describe('Parámetros de seguimiento (RF-79, RF-136)', () => {
  it('título, alcance global y advertencia de cambios no retroactivos, sin <main> propio', () => {
    const html = render();
    const text = textOf(html);

    expect(html).toMatch(/<h1[^>]*>Parámetros de seguimiento<\/h1>/);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain('<main');
    expect(html).not.toContain('<nav');
    expect(text).toContain('Son de alcance global: aplican a todos los participantes y no existen valores por participante.');
    expect(text).toContain('no reescribe los resultados históricos ya registrados');
  });

  it('muestra los 13 parámetros, agrupados, con nombre legible y código técnico', () => {
    const html = render();

    expect(html.match(/<article/g)).toHaveLength(13);
    expect(html.match(/<h2/g)).toHaveLength(3);
    for (const { type, label } of THRESHOLD_PARAMETERS) {
      const fragment = card(html, type);
      expect(fragment).toContain(`>${label}</h3>`);
      expect(fragment).toContain(`>${type}</p>`);
    }
  });

  it('valor vigente, unidad legible y fecha en hora de Colombia', () => {
    const html = render();
    const inactivity = textOf(card(html, 'INACTIVIDAD'));

    expect(inactivity).toContain('Valor vigente 7');
    expect(inactivity).toContain('Unidad días');
    expect(card(html, 'INACTIVIDAD')).toContain('<time dateTime="2026-12-01T12:00:00.000Z">1 de dic de 2026, 07:00<span class="sr-only"> (hora de Colombia)</span></time>');
    expect(textOf(card(html, 'PESOS_ADHERENCIA'))).toContain('Unidad proporción');
    expect(textOf(card(html, 'REFERENCIA_CUMPLIMIENTO_DIARIO'))).toContain('Unidad categoría');
    expect(textOf(card(html, 'RANGO_FRECUENCIA_DIARIA'))).toContain('Unidad episodios');
  });

  it.each([
    ['CRAVING_ELEVADO', ['id="umbral-craving-elevado-valor"', 'inputMode="decimal"', 'Entre 1 y 4, admite decimales con punto. Unidad: puntaje.']],
    ['INACTIVIDAD', ['id="umbral-inactividad-valor"', 'inputMode="numeric"', 'Entre 1 y 60, número entero. Unidad: días.']],
    ['HORAS_ABANDONO_SESION', ['Entre 1 y 168, número entero. Unidad: horas.']],
    ['PESOS_ADHERENCIA', ['id="umbral-pesos-adherencia-chat"', 'id="umbral-pesos-adherencia-diario"', 'id="umbral-pesos-adherencia-gamificacion"', 'id="umbral-pesos-adherencia-notificaciones"', 'Suma actual: 1. Suma exacta: 1.']],
    ['PESOS_PROGRESO', ['id="umbral-pesos-progreso-consumo"', 'id="umbral-pesos-progreso-adherencia"', 'id="umbral-pesos-progreso-emocional"']],
    ['CLASIFICACION_PROGRESO', ['id="umbral-clasificacion-progreso-cut0"', 'id="umbral-clasificacion-progreso-cut2"', 'Fin de Inicial', 'Inicio de Completado.']],
    ['PUNTAJE_EMOCIONAL', ['<table', 'id="umbral-puntaje-emocional-motivado"', '>MOTIVADO</label>']],
    ['REFERENCIA_CUMPLIMIENTO_DIARIO', ['<select', '<option value="OPTIMO" selected="">Óptimo</option>', '<option value="MINIMO">Mínimo</option>']],
  ])('%s usa su editor', (type, fragments) => {
    const fragment = card(render(), type);
    for (const expected of fragments) expect(fragment).toContain(expected);
  });

  it('la clasificación muestra las cuatro filas completas, de 0 a 100', () => {
    const text = textOf(card(render(), 'CLASIFICACION_PROGRESO'));

    expect(text).toContain('Inicial 0 25');
    expect(text).toContain('En avance 25 50');
    expect(text).toContain('Avanzado 50 75');
    expect(text).toContain('Completado 75 100');
    expect(text).not.toContain('CONSOLIDADO');
  });

  it('los puntajes emocionales salen del backend, no de una lista fija', () => {
    const data = thresholdsResponse({ PUNTAJE_EMOCIONAL: { CALMADO: 80, EUFORICO: 55 } });
    const fragment = card(render({ items: items({}, data) }), 'PUNTAJE_EMOCIONAL');

    expect(fragment).toContain('>CALMADO</label>');
    expect(fragment).toContain('>EUFORICO</label>');
    expect(fragment).not.toContain('MOTIVADO');
  });

  it('pesos: muestra suma, lo que falta y lo que sobra sin normalizar', () => {
    const entry = (draft) => ({ PESOS_PROGRESO: { draft } });
    const missing = textOf(card(render({ items: items(entry({ consumo: '0.4', adherencia: '0.4', emocional: '0.1' })) }), 'PESOS_PROGRESO'));
    const over = textOf(card(render({ items: items(entry({ consumo: '0.4', adherencia: '0.4', emocional: '0.25' })) }), 'PESOS_PROGRESO'));
    const incomplete = textOf(card(render({ items: items(entry({ consumo: '', adherencia: '0.4', emocional: '0.2' })) }), 'PESOS_PROGRESO'));

    expect(missing).toContain('Suma actual: 0.9. Faltan 0.1 para llegar a 1.');
    expect(over).toContain('Suma actual: 1.05. Sobran 0.05 para llegar a 1.');
    expect(incomplete).toContain('Completa todos los pesos con números válidos para calcular la suma.');
  });

  it('justificación opcional con máximo de 500 caracteres', () => {
    const fragment = card(render(), 'CRAVING_ELEVADO');

    expect(fragment).toContain('Justificación del cambio (opcional)');
    expect(fragment).toMatch(/<textarea[^>]*maxLength="500"/);
    expect(textOf(fragment)).toContain('0 de 500 caracteres.');
  });

  it('sin cambios, «Guardar cambio» y «Descartar cambios» están deshabilitados', () => {
    const fragment = card(render(), 'CRAVING_ELEVADO');

    expect(fragment).toMatch(/<button type="submit"[^>]*disabled=""[^>]*>[\s\S]*Guardar cambio/);
    expect(fragment).toMatch(/<button type="button"[^>]*disabled=""[^>]*>[\s\S]*Descartar cambios/);
  });

  it('con un cambio válido se puede guardar; mientras guarda, el botón lo indica', () => {
    const dirty = items({ CRAVING_ELEVADO: { draft: '4' } });
    expect(card(render({ items: dirty }), 'CRAVING_ELEVADO')).not.toMatch(/<button type="submit"[^>]*disabled=""/);

    const saving = card(render({ items: dirty, savingType: 'CRAVING_ELEVADO', isBusy: true }), 'CRAVING_ELEVADO');
    expect(saving).toContain('Guardando...');
    expect(saving).toMatch(/<button type="submit"[^>]*disabled=""/);
  });

  it('muestra el error de validación de cada campo', () => {
    const fragment = card(render({ items: items({ INACTIVIDAD: { draft: '61', attempted: true } }) }), 'INACTIVIDAD');

    expect(fragment).toContain('Debe estar entre 1 y 60.');
    expect(fragment).toContain('aria-invalid="true"');
  });

  it('no ofrece edición por participante', () => {
    const text = textOf(render());
    expect(text).not.toMatch(/P-[0-9A-F]{8}|por estudiante|seleccionar participante/i);
  });
});

describe('Avisos de guardado', () => {
  const withFeedback = (feedback) => card(render({ items: items({ INACTIVIDAD: { draft: '8', feedback } }) }), 'INACTIVIDAD');

  it('409: mensaje exacto del backend, explicación propia aparte y «Recargar»', () => {
    const message = 'El valor del parámetro cambió; recargue y vuelva a intentarlo.';
    const fragment = withFeedback(classifySaveError(httpError(409, { codigo: 'CONFLICTO_CONCURRENCIA_UMBRAL', message })));
    const text = textOf(fragment);

    expect(text).toContain('La configuración cambió en otra sesión');
    expect(fragment).toContain(`<span>${message}</span>`);
    expect(text).toContain('se descartará el valor que escribiste para este parámetro');
    expect(fragment).toMatch(/<button[^>]*>[\s\S]*Recargar<\/button>/);
    // Guardar queda bloqueado hasta recargar.
    expect(fragment).toMatch(/<button type="submit"[^>]*disabled=""/);
  });

  it.each([
    [400, 'VALOR_UMBRAL_INVALIDO', 'El valor ingresado no es válido para este umbral. Verifique el rango permitido.', 'Valor no válido', false],
    [403, 'ACCESO_DENEGADO', 'No tiene permisos para configurar umbrales del módulo de seguimiento.', 'Sin permiso para guardar', false],
    [404, 'TIPO_UMBRAL_NO_EXISTE', 'El tipo de umbral seleccionado no existe.', 'Parámetro no disponible', true],
    [500, 'ERROR_GUARDAR_UMBRAL', 'No fue posible guardar la configuración del umbral en este momento. Intente nuevamente más tarde.', 'No se pudo confirmar el cambio', true],
    [503, 'M05_NO_DISPONIBLE', 'El módulo de seguimiento no se encuentra disponible en este momento.', 'No se pudo confirmar el cambio', true],
  ])('%d %s: texto del backend sin alterar', (status, codigo, message, title, reload) => {
    const fragment = withFeedback(classifySaveError(httpError(status, { codigo, message })));

    expect(textOf(fragment)).toContain(title);
    expect(fragment).toContain(`<span>${message}</span>`);
    expect(/Recargar<\/button>/.test(fragment)).toBe(reload);
  });

  it('red: no afirma que se aplicó ni que se rechazó', () => {
    const text = textOf(withFeedback(classifySaveError(toApiError(new Error('Network Error')))));

    expect(text).toContain('el cambio pudo aplicarse o no');
    expect(text).toContain('Recarga para ver el valor vigente antes de volver a guardar.');
    expect(text).not.toContain('Cambio guardado');
  });

  it('cambio aplicado y valor ya vigente', () => {
    const appliedText = textOf(withFeedback({ result: R.APPLIED, message: '', needsReload: false }));
    const unchangedText = textOf(withFeedback({ result: R.UNCHANGED, message: '', needsReload: false }));

    expect(appliedText).toContain('Cambio guardado');
    expect(unchangedText).toContain('El valor ya estaba vigente.');
    expect(unchangedText).not.toContain('Cambio guardado');
  });

  it('un mensaje con marcado se muestra como texto', () => {
    const fragment = withFeedback(classifySaveError(httpError(400, { codigo: 'VALOR_UMBRAL_INVALIDO', message: '<img src=x onerror=alert(1)>' })));

    expect(fragment).not.toContain('<img');
    expect(fragment).toContain('&lt;img');
  });
});

describe('Estados de la consulta', () => {
  it('cargando: esqueleto, sin tarjetas ni botón de recarga', () => {
    const html = render({ items: [], status: L.LOADING, isLoading: true, isBusy: true });

    expect(textOf(html)).toContain('Cargando parámetros...');
    expect(html).not.toContain('<article');
    expect(html).not.toContain('Recargar valores');
  });

  it('503 del GET: mensaje exacto y recarga manual', () => {
    const mensaje = 'El módulo de seguimiento no se encuentra disponible en este momento.';
    const error = classifyLoadError(httpError(503, { codigo: 'M05_NO_DISPONIBLE', mensaje }));
    const html = render({ items: [], status: error.status, error });

    expect(textOf(html)).toContain('Seguimiento no disponible');
    expect(html).toContain(`<span>${mensaje}</span>`);
    expect(html).toContain('Recargar valores');
    expect(html).not.toContain('<article');
  });

  it('403 del GET: sin valores y sin recarga', () => {
    const error = classifyLoadError(httpError(403, { mensaje: 'No tiene permisos.' }));
    const html = render({ items: [], status: error.status, error });

    expect(textOf(html)).toContain('Sin acceso a la configuración');
    expect(html).not.toContain('<article');
    expect(html).not.toContain('Recargar valores');
  });

  it('respuesta no válida: no se muestran valores', () => {
    const html = render({ items: [], status: L.INVALID_RESPONSE, error: { status: L.INVALID_RESPONSE, message: '', canRetry: true } });

    expect(textOf(html)).toContain('Respuesta no válida');
    expect(html).not.toContain('<article');
  });

  it('una recarga fallida conserva los valores y lo advierte', () => {
    const error = classifyLoadError(httpError(500));
    const html = render({ status: error.status, error });

    expect(html.match(/<article/g)).toHaveLength(13);
    expect(textOf(html)).toContain('Los valores mostrados son los de la última consulta correcta.');
  });

  it('sin sesión redirige al inicio de sesión y no muestra la configuración', () => {
    expect(render({ items: [], status: L.UNAUTHENTICATED })).not.toContain('Parámetros de seguimiento');

    state.value = { ...BASE, items: [], hasEntries: false, status: L.UNAUTHENTICATED };
    const element = ThresholdSettingsPage();
    expect(element.type).toBe(Navigate);
    expect(element.props).toMatchObject({ to: '/login', replace: true });
  });
});

describe('Privacidad y seguridad del código', () => {
  const ROOT = fileURLToPath(new URL('../..', import.meta.url));
  const FILES = [
    'api/configuracion/listarUmbrales.js',
    'api/configuracion/actualizarUmbral.js',
    'services/thresholdSettings.js',
    'types/thresholdSettings.js',
    'utils/thresholdSettingsMessages.js',
    'utils/thresholdValueText.js',
    'pages/ThresholdSettingsPage/ThresholdSettingsPage.jsx',
    'pages/ThresholdSettingsPage/hooks/useThresholdSettingsPage.js',
    ...readdirSync(join(ROOT, 'components/ThresholdEditors')).map((name) => `components/ThresholdEditors/${name}`),
    ...readdirSync(join(ROOT, 'components/ThresholdParameterCard')).map((name) => `components/ThresholdParameterCard/${name}`),
  ];

  it.each(FILES)('%s: sin almacenamiento, consola, HTML crudo ni identificadores de usuario', (name) => {
    const code = readFileSync(join(ROOT, name), 'utf8');

    expect(code).not.toMatch(/localStorage|sessionStorage|console\.|dangerouslySetInnerHTML|innerHTML/);
    expect(code).not.toMatch(/id_usuario|codigo_participante/);
  });

  it('el hook no reintenta escrituras por su cuenta', () => {
    const code = readFileSync(join(ROOT, 'pages/ThresholdSettingsPage/hooks/useThresholdSettingsPage.js'), 'utf8');

    expect(code.match(/updateThreshold\(/g)).toHaveLength(1);
    expect(code).not.toMatch(/setInterval|retry/i);
  });
});
