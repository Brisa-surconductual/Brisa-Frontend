import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  classifyHistoryError,
  interpretHistory,
  invalidHistoryResponse,
} from '../../services/indicatorHistory.js';
import {
  EMPTY_MESSAGE,
  IN_PROGRESS_MESSAGE,
  TECHNICAL_IDS,
  closedUnit,
  emptyHistory,
  history,
  programHistory,
  withoutData,
} from '../../test-utils/indicatorHistoryFixtures.js';
import {
  HISTORY_LOAD_STATUS as L,
  HISTORY_RANGE,
} from '../../types/indicatorHistory.js';

import { IndicatorHistoryPage } from './index.js';

const state = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useIndicatorHistoryPage.js', () => ({
  useIndicatorHistoryPage: () => state.value,
}));

const base = (indicator = 'CONSUMO', range = HISTORY_RANGE.ALL) => ({
  indicator,
  range,
  selectIndicator: vi.fn(),
  selectRange: vi.fn(),
  reload: vi.fn(),
});

const ready = (data, range) => ({
  ...base(data.indicador, range),
  load: { status: L.READY, error: null },
  view: interpretHistory(data, { indicator: data.indicador }).view,
  isLoading: false,
});

const failed = (failure) => ({
  ...base(),
  load: { status: failure.status, error: failure },
  view: null,
  isLoading: false,
});

const http = (status, codigo, mensaje = 'Mensaje del backend.') =>
  classifyHistoryError(toApiError({ response: { status, data: { status, codigo, mensaje } } }));

function render(value) {
  state.value = value;
  return renderToStaticMarkup(
    <MemoryRouter>
      <IndicatorHistoryPage />
    </MemoryRouter>,
  );
}

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

beforeEach(() => vi.clearAllMocks());

describe('IndicatorHistoryPage: encabezado y filtros (RF-76)', () => {
  it('título, descripción, «Volver a Progreso» y «Actualizar»', () => {
    const html = render(ready(programHistory('CONSUMO')));

    expect(html).toContain('<h1 id="historico-titulo"');
    expect(html).toContain('Histórico de indicadores');
    expect(html).toContain('href="/app/estudiante/progreso"');
    expect(html).toContain('Volver a Progreso');
    expect(html).toContain('Actualizar');
  });

  it('cinco indicadores y dos rangos como opciones nativas, con el actual marcado', () => {
    const html = render(ready(programHistory('ADHERENCIA'), HISTORY_RANGE.LAST_UNITS));

    for (const label of ['Consumo', 'Adherencia', 'Estado emocional', 'Craving', 'Progreso']) {
      expect(html).toContain(label);
    }
    expect(html.match(/name="historico-indicador"/g)).toHaveLength(5);
    expect(html.match(/name="historico-rango"/g)).toHaveLength(2);
    const checked = [...html.matchAll(/<input[^>]*checked=""[^>]*>/g)].map(([tag]) =>
      tag.match(/value="([^"]+)"/)[1],
    );
    expect(checked).toEqual(['ADHERENCIA', 'LAST_UNITS']);
    expect(html).toContain('Todo el programa');
    expect(html).toContain('Últimas 4 unidades');
    expect(html.match(/<legend/g)).toHaveLength(2);
  });

  it('los filtros se ven también mientras carga y con error', () => {
    const loading = render({ ...base(), load: { status: L.LOADING, error: null }, view: null, isLoading: true });
    expect(loading).toContain('name="historico-indicador"');
    expect(loading).toContain('Cargando tu histórico');

    expect(render(failed(http(500, 'ERROR_CONSULTA_HISTORICO')))).toContain('name="historico-rango"');
  });
});

describe('IndicatorHistoryPage: contenido', () => {
  it('gráfica y detalle en el orden del backend, con definitivo y provisional', () => {
    const html = render(ready(programHistory('ADHERENCIA')));
    const plain = text(html);

    expect(html).toContain('Evolución por unidad · Adherencia');
    expect(html).toContain('Detalle por unidad · Adherencia');
    expect(plain.indexOf('Semana 1')).toBeLessThan(plain.indexOf('Semana 4'));
    expect(html.match(/data-mark="final"/g)).toHaveLength(3);
    expect(html.match(/data-mark="provisional"/g)).toHaveLength(1);
    expect(plain.match(/Definitivo/g).length).toBeGreaterThanOrEqual(3);
    expect(plain).toContain('Provisional');
    expect(plain).toContain(IN_PROGRESS_MESSAGE);
    expect(plain).toContain('80,5 %');
  });

  it('la gráfica es decorativa y el detalle es una lista ordenada con títulos por unidad', () => {
    const html = render(ready(programHistory('CRAVING')));

    expect(html).toMatch(/<div aria-hidden="true"[^>]*>.*data-mark/s);
    expect(html).toContain('<ol');
    expect(html.match(/<h3/g)).toHaveLength(4);
  });

  it('histórico vacío: mensaje del backend, sin gráfica ni lista', () => {
    const html = render(ready(emptyHistory('PROGRESO')));

    expect(html).toContain(EMPTY_MESSAGE);
    expect(html).not.toContain('data-mark');
    expect(html).not.toContain('<ol');
    expect(html).not.toContain('role="alert"');
  });

  it('unidad cerrada sin dato: aparece con su causa en lenguaje claro, nunca el código', () => {
    const data = history('CRAVING', [
      closedUnit('CRAVING', 1),
      closedUnit('CRAVING', 2, withoutData('CRAVING', 'AUSENCIA_CRAVING_SIGNIFICATIVO')),
    ]);
    const html = render(ready(data));

    expect(html).toContain('Semana 2');
    expect(html).toContain('Sin dato');
    expect(html).toContain('No registraste un deseo de consumo significativo en esta unidad.');
    expect(html).not.toContain('AUSENCIA_CRAVING_SIGNIFICATIVO');
    expect(html).toContain('data-mark="none"');
  });

  it('un cero válido se pinta como cero, no como falta de dato', () => {
    const data = history('ADHERENCIA', [closedUnit('ADHERENCIA', 1, { valor: 0 })]);
    const html = render(ready(data));

    expect(html).toContain('data-mark="zero"');
    expect(html).not.toContain('data-mark="none"');
    expect(text(html)).toContain('0 %');
  });

  it('progreso sin participación: puntaje 0 explícito, sin nivel «Inicial»', () => {
    const data = history('PROGRESO', [
      closedUnit('PROGRESO', 1, { valor: 0, nivel: null, sin_participacion: true }),
    ]);
    const plain = text(render(ready(data)));

    expect(plain).toContain('0 de 100');
    expect(plain).toContain('Sin participación registrada en esta unidad');
    expect(plain).not.toContain('Inicial');
  });

  it('estado emocional: distribución con etiquetas y predominantes, sin gráfica numérica', () => {
    const tie = closedUnit('ESTADO_EMOCIONAL', 1, {
      estados_predominantes: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' },
        { codigo: 'NEUTRO', etiqueta: 'Tranquilo' },
      ],
      distribucion: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad', porcentaje: 50 },
        { codigo: 'NEUTRO', etiqueta: 'Tranquilo', porcentaje: 50 },
      ],
    });
    const html = render(ready(history('ESTADO_EMOCIONAL', [tie])));
    const plain = text(html);

    expect(html).not.toContain('data-mark');
    expect(plain).toContain('Con ansiedad, Tranquilo');
    expect(plain).toContain('Estos estados empataron como predominantes.');
    expect(plain.match(/Predominante/g)).toHaveLength(2);
    expect(plain).toContain('50 %');
    expect(html).toContain('aria-label="Distribución de estados"');
  });

  it('no muestra identificadores técnicos ni códigos emocionales', () => {
    for (const indicator of ['CONSUMO', 'ESTADO_EMOCIONAL', 'PROGRESO']) {
      const plain = text(render(ready(programHistory(indicator))));
      for (const id of TECHNICAL_IDS) expect(plain).not.toContain(id);
    }
  });

  it('no muestra texto de diario ni de chat aunque llegara en la respuesta', () => {
    const data = programHistory('ESTADO_EMOCIONAL');
    data.unidades[0].texto_entrada = 'Texto privado del diario';
    data.unidades[0].respuesta_chat = 'Respuesta privada del chat';

    expect(render(ready(data))).not.toContain('privad');
  });

  it('con 52 unidades la gráfica quita las cifras y deja solo las etiquetas de los extremos', () => {
    const units = Array.from({ length: 52 }, (_, index) =>
      closedUnit('ADHERENCIA', index + 1, { id_unidad_temporal: `id-${index}` }),
    );
    const html = render(ready(history('ADHERENCIA', units)));

    expect(html).toContain('repeat(52, minmax(0, 1fr))');
    expect(html.match(/data-mark="final"/g)).toHaveLength(52);
    expect(html).toContain('>1</span>');
    expect(html).toContain('>52</span>');
    expect(html).not.toContain('>26</span>');
  });
});

describe('IndicatorHistoryPage: errores', () => {
  it('401 lleva a iniciar sesión, sin contenido', () => {
    expect(render(failed(http(401, 'NO_AUTENTICADO')))).toBe('');
  });

  it('403 muestra un acceso denegado propio, sin el mensaje del backend ni reintento', () => {
    const html = render(failed(http(403, 'ROL_NO_PERMITIDO')));

    expect(html).toContain('No tienes acceso a esta consulta con tu sesión actual.');
    expect(html).not.toContain('Mensaje del backend.');
    expect(html).not.toContain('Reintentar');
  });

  it('400 muestra el mensaje del backend sin reintento', () => {
    const html = render(failed(http(400, 'INDICADOR_NO_VALIDO', 'El indicador solicitado no es válido.')));

    expect(html).toContain('El indicador solicitado no es válido.');
    expect(html).not.toContain('Reintentar');
  });

  it('500 muestra el mensaje funcional del backend', () => {
    const html = render(failed(http(500, 'ERROR_CONSULTA_HISTORICO', 'No fue posible consultar las métricas históricas del usuario.')));
    expect(html).toContain('No fue posible consultar las métricas históricas del usuario.');
  });

  it('sin conexión y respuesta inválida ofrecen reintentar', () => {
    const offline = render(failed(classifyHistoryError(toApiError(new Error('Network Error')))));
    const invalid = render(failed(invalidHistoryResponse()));

    expect(offline).toContain('Reintentar');
    expect(invalid).toContain('Recibimos una respuesta de tu histórico que no pudimos interpretar.');
    expect(invalid).toContain('Reintentar');
    expect(invalid).not.toContain('data-mark');
  });
});

describe('IndicatorHistoryPage: móvil (360 px)', () => {
  it('las opciones se acomodan en varias filas y miden al menos 44 px', () => {
    const html = render(ready(programHistory('CONSUMO')));

    expect(html).toContain('flex flex-wrap gap-[var(--space-2)]');
    expect(html.match(/min-h-\[44px\]/g).length).toBeGreaterThanOrEqual(7);
  });

  it('el contenido no fuerza ancho: columnas flexibles y bloques con min-w-0', () => {
    const html = render(ready(programHistory('ADHERENCIA')));

    expect(html).toContain('minmax(0, 1fr)');
    expect(html).toContain('w-full min-w-0 max-w-[720px]');
    expect(html).not.toMatch(/min-w-\[[1-9]\d{2,}px\]/);
    expect(html).not.toContain('overflow-x-auto');
  });
});
