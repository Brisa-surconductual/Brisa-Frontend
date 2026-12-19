import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  classifySummaryError,
  interpretSummary,
  invalidSummaryResponse,
} from '../../services/progressSummary.js';
import {
  TECHNICAL_IDS,
  allInState,
  emptySummary,
  fullSummary,
  withIndicator,
} from '../../test-utils/progressSummaryFixtures.js';
import { SUMMARY_LOAD_STATUS as L } from '../../types/progressSummary.js';

import { ProgressSummaryPage } from './index.js';

const state = vi.hoisted(() => ({ value: null, reload: null }));

vi.mock('./hooks/useProgressSummaryPage.js', () => ({
  useProgressSummaryPage: () => state.value,
}));

function ready(data) {
  return {
    load: { status: L.READY, error: null },
    view: interpretSummary(data).view,
    isLoading: false,
    reload: state.reload,
  };
}

const loading = () => ({
  load: { status: L.LOADING, error: null },
  view: null,
  isLoading: true,
  reload: state.reload,
});

const failed = (failure) => ({
  load: { status: failure.status, error: failure },
  view: null,
  isLoading: false,
  reload: state.reload,
});

const http = (status, codigo, mensaje = 'Mensaje del backend.') =>
  classifySummaryError(toApiError({ response: { status, data: { status, codigo, mensaje } } }));

function render(value) {
  state.value = value;
  return renderToStaticMarkup(
    <MemoryRouter>
      <ProgressSummaryPage />
    </MemoryRouter>,
  );
}

const LINKS = [
  'href="/app/estudiante/progreso/frecuencia"',
  'href="/app/estudiante/progreso/logros"',
  'href="/app/estudiante/progreso/frecuencia#historial-unidades"',
  'href="/app/estudiante/progreso/historico"',
];

const INDICATOR_TITLES = [
  'Racha sin vapear',
  'Tendencia de consumo',
  'Adherencia',
  'Estado emocional predominante',
  'Último progreso',
  'Retroalimentación',
];

beforeEach(() => {
  state.reload = vi.fn();
});

describe('ProgressSummaryPage (RF-73, RF-81)', () => {
  it('cargando: región ocupada, sin indicadores ni errores, con los accesos visibles', () => {
    const html = render(loading());

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Cargando tu progreso');
    expect(html).not.toContain('Racha sin vapear');
    expect(html).not.toContain('role="alert"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Actualizar/);
    for (const link of LINKS) expect(html).toContain(link);
  });

  it('encabezado «Mi progreso» con un solo h1, descripción y unidad actual', () => {
    const html = render(ready(fullSummary()));

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(/<h1[^>]*id="progreso-titulo"[^>]*>Mi progreso<\/h1>/);
    expect(html).toContain('Un vistazo a cómo vas en el programa');
    expect(html).toContain('Unidad actual: Semana 2');
    expect(html).toContain('Actualizar</button>');
    expect(html).not.toContain('disabled=""');
    expect(html).not.toContain('<main');
  });

  it('sin unidad vigente no inventa una', () => {
    const html = render(ready(fullSummary({ unidad_actual: null })));
    expect(html).not.toContain('Unidad actual');
  });

  it('éxito: los seis indicadores en orden, cada uno con su título', () => {
    const html = render(ready(fullSummary()));
    const positions = INDICATOR_TITLES.map((title) => html.indexOf(`${title}</h2>`));

    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(html).toContain('5 días');
    expect(html).toContain('Máximo histórico: 9 días');
    expect(html).toContain('Racha activa');
    expect(html).toContain('Tu consumo disminuyó');
    expect(html).toContain('71,9 %');
    expect(html).toContain('Avanzado');
    expect(html).toContain('Puntaje: 68 de 100');
    expect(html).toContain('De tu última unidad cerrada.');
    expect(html).toContain('Vas por buen camino');
  });

  it('cada indicador muestra la fecha de su último cálculo en hora de Colombia', () => {
    const html = render(ready(fullSummary()));
    expect(html.match(/Último cálculo: 6 de diciembre de 2026/g)).toHaveLength(6);
    expect(html).toContain('(hora de Colombia)');
  });

  it('sin fecha de cálculo no muestra ninguna', () => {
    const data = withIndicator('adherencia', { fecha_ultimo_calculo: null });
    expect(render(ready(data)).match(/Último cálculo:/g)).toHaveLength(5);
  });

  it('los valores provisionales se identifican', () => {
    const html = render(ready(fullSummary()));
    expect(html.match(/>Provisional</g)).toHaveLength(2);
    expect(html).toContain('La unidad sigue en curso');
    expect(html).toContain('Este mensaje usa una plantilla provisional');
  });

  it('estado emocional: etiquetas del backend, todas en empate, nunca el código', () => {
    const data = withIndicator('estado_emocional_predominante', {
      valor: [
        { codigo: 'ANSIOSO', etiqueta: 'Con ansiedad' },
        { codigo: 'TRISTE', etiqueta: 'Con tristeza' },
      ],
    });
    const html = render(ready(data));

    expect(html).toContain('>Con ansiedad</li>');
    expect(html).toContain('>Con tristeza</li>');
    expect(html).not.toContain('ANSIOSO');
    expect(html).not.toContain('TRISTE');
  });

  it('no expone identificadores técnicos ni la versión de la plantilla', () => {
    const html = render(ready(fullSummary()));

    for (const id of TECHNICAL_IDS) expect(html).not.toContain(id);
    expect(html).not.toMatch(/version|plantilla 1|id_unidad|NO_CALCULADA|ACTUALIZADO|DESACTUALIZADO/);
  });

  it('sin participación: lo dice, sin nivel «Inicial» ni puntaje', () => {
    const data = withIndicator('ultimo_progreso', { puntaje: 0, nivel: null, sin_participacion: true });
    const html = render(ready(data));

    expect(html).toContain('Sin participación registrada');
    expect(html).not.toContain('Inicial');
    expect(html).not.toContain('Puntaje:');
  });

  it('adherencia 0 se muestra como «0 %»', () => {
    const html = render(ready(withIndicator('adherencia', { valor: 0 })));
    expect(html).toContain('>0 %</p>');
  });

  it('sin cierre: último progreso y retroalimentación lo dicen sin cifras', () => {
    const data = {
      ...fullSummary(),
      ultimo_progreso: emptySummary().ultimo_progreso,
      retroalimentacion: emptySummary().retroalimentacion,
    };
    const html = render(ready(data));

    expect(html).toContain('Todavía no se ha cerrado ninguna unidad.');
    expect(html).toContain('Todavía no hay retroalimentación de una unidad cerrada.');
    expect(html).not.toContain('Puntaje:');
  });

  it.each([
    ['DESACTUALIZADO', 'Algunos datos pueden no estar al día', 'Puede no estar al día'],
    ['CALCULANDO', 'Estamos calculando algunos de tus datos', 'Calculando'],
    ['ERROR_CALCULO', 'No pudimos actualizar algunos de tus datos', 'No se pudo actualizar'],
  ])('%s: aviso general y marca en cada tarjeta', (estado, title, badge) => {
    const html = render(ready(allInState(estado)));

    expect(html).toContain('aria-label="Avisos sobre tus datos"');
    expect(html).toContain(title);
    expect(html.match(new RegExp(`</svg>${badge}</span>`, 'g'))).toHaveLength(6);
  });

  it('un error de cálculo no se anuncia como cálculo en curso', () => {
    const html = render(ready(allInState('ERROR_CALCULO')));
    expect(html).not.toContain('Estamos calculando');
  });

  it('todo actualizado: sin avisos', () => {
    const html = render(ready(allInState('ACTUALIZADO')));
    expect(html).not.toContain('Avisos sobre tus datos');
    expect(html).not.toContain('Puede no estar al día');
  });

  it('sin datos: estado vacío propio, sin tarjetas vacías ni alarmas', () => {
    const html = render(ready(emptySummary()));

    expect(html).toContain('Todavía no hay datos de tu progreso');
    expect(html).not.toContain('Racha sin vapear');
    expect(html).not.toContain('Avisos sobre tus datos');
    expect(html).not.toContain('role="alert"');
    for (const link of LINKS) expect(html).toContain(link);
  });

  it('un indicador sin datos dice «Todavía no hay datos disponibles» sin convertirse en 0', () => {
    const data = withIndicator('adherencia', { disponible: false, valor: null, tipo_valor: null, fecha_ultimo_calculo: null });
    const html = render(ready(data));

    expect(html).toContain('Todavía no hay datos disponibles.');
    expect(html).not.toContain('0 %');
  });

  it('una sola columna en móvil y dos desde tableta', () => {
    const html = render(ready(fullSummary()));
    expect(html).toContain('grid grid-cols-1 gap-[var(--space-4)] md:grid-cols-2');
    expect(html).toContain('max-w-[720px]');
  });

  it('accesos a frecuencia, logros, histórico de consumo e histórico de indicadores', () => {
    const html = render(ready(fullSummary()));

    for (const link of LINKS) expect(html.match(new RegExp(link, 'g'))).toHaveLength(1);
    expect(html).toContain('Frecuencia de consumo');
    expect(html).toContain('Mis logros');
    expect(html).toContain('Histórico de consumo');
    expect(html).toContain('Histórico de indicadores');
    expect(html).toContain(
      'Compara tu evolución en consumo, adherencia, emociones, craving y progreso.',
    );
  });

  it('«Histórico de consumo» se conserva: mismo texto y misma ancla de la frecuencia', () => {
    const html = render(ready(fullSummary()));
    const consumo = html.indexOf('href="/app/estudiante/progreso/frecuencia#historial-unidades"');

    expect(consumo).toBeGreaterThan(-1);
    expect(html.slice(consumo, consumo + 1500)).toContain('Histórico de consumo');
    expect(html).toContain('Tu promedio en las unidades anteriores.');
  });

  it('401: redirige al inicio de sesión', () => {
    expect(render(failed(http(401, 'NO_AUTENTICADO')))).toBe('');
  });

  it('403: acceso denegado propio, sin el mensaje del backend ni reintento', () => {
    const html = render(failed(http(403, 'ROL_NO_PERMITIDO')));

    expect(html).toContain('role="alert"');
    expect(html).toContain('No tienes acceso a esta consulta');
    expect(html).not.toContain('Mensaje del backend.');
    expect(html).not.toContain('Reintentar');
    expect(html).not.toContain('Racha sin vapear');
  });

  it('red: texto común sin conexión, reintento y accesos visibles', () => {
    const html = render(failed(classifySummaryError(toApiError(new Error('Network Error')))));

    expect(html).toContain('No hay conexión');
    expect(html).toContain('Reintentar');
    expect(html).not.toContain('Racha sin vapear');
    for (const link of LINKS) expect(html).toContain(link);
  });

  it('5xx: mensaje del backend con reintento', () => {
    const html = render(failed(http(500, 'ERROR_INTERNO')));
    expect(html).toContain('Mensaje del backend.');
    expect(html).toContain('Reintentar');
  });

  it('respuesta inválida: aviso propio con reintento y sin indicadores parciales', () => {
    const html = render(failed(invalidSummaryResponse()));

    expect(html).toContain('no pudimos interpretar');
    expect(html).toContain('Reintentar');
    expect(html).not.toContain('Racha sin vapear');
    expect(html).not.toContain('Unidad actual');
  });

  it('el reintento y «Actualizar» usan la recarga manual del hook', () => {
    state.value = failed(invalidSummaryResponse());
    const handlers = [];
    const walk = (node) => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== 'object' || !node.props) return;
      if (node.props.onClick) handlers.push(node.props.onClick);
      if (node.props.onRetry) handlers.push(node.props.onRetry);
      walk(node.props.children);
    };

    // La página es delgada: se recorre su árbol sin montarla.
    walk(ProgressSummaryPage());

    expect(handlers).toEqual([state.reload, state.reload]);
  });
});
