import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import {
  classifyFrequencyError,
  interpretFrequency,
  invalidFrequencyResponse,
  unitOptionsFrom,
} from '../../services/consumptionFrequency.js';
import {
  frequencyResponse,
  noUnitResponse,
  trend,
  UNIT_ID,
} from '../../test-utils/consumptionFrequencyFixtures.js';
import {
  classifyStreakError,
  interpretStreak,
  invalidStreakResponse,
} from '../../services/streak.js';
import { streakResponse } from '../../test-utils/streakFixtures.js';
import { FREQUENCY_LOAD_STATUS as L } from '../../types/consumptionFrequency.js';
import { STREAK_LOAD_STATUS as S } from '../../types/streak.js';

import { ConsumptionFrequencyPage } from './index.js';

const state = vi.hoisted(() => ({ value: null, streak: null, streakArgs: [], anchorArgs: [] }));

vi.mock('./hooks/useHistoryAnchorScroll.js', () => ({
  useHistoryAnchorScroll: (...args) => state.anchorArgs.push(args),
}));

vi.mock('./hooks/useConsumptionFrequencyPage.js', () => ({
  useConsumptionFrequencyPage: () => state.value,
}));

vi.mock('./hooks/useStreakQuery.js', () => ({
  useStreakQuery: (...args) => {
    state.streakArgs.push(args);
    return state.streak;
  },
}));

const noop = () => {};

function ready(overrides) {
  const { view } = interpretFrequency(frequencyResponse(overrides));
  return {
    load: { status: L.READY, error: null },
    view,
    options: unitOptionsFrom(view),
    selectedUnitId: null,
    isLoading: false,
    reload: noop,
    selectUnit: noop,
    showCurrentUnit: noop,
  };
}

const failed = (failure) => ({ ...ready(), load: { status: failure.status, error: failure }, view: null });

const http = (status, codigo, mensaje = 'Del backend.') => ({ status, codigo, mensaje, reintentable: status >= 500 });

// Desde los avisos de frecuencia: la tarjeta de racha (RF-59) tiene su propia fecha.
function frequencyRegion(html) {
  const start = html.indexOf('aria-label="Estado del cálculo"');
  expect(start).toBeGreaterThan(-1);
  return html.slice(start);
}

function render(value) {
  state.value = value;
  return renderToStaticMarkup(
    <MemoryRouter>
      <ConsumptionFrequencyPage />
    </MemoryRouter>,
  );
}

const streakReady = (data = streakResponse()) => ({
  load: { status: S.READY, error: null },
  view: interpretStreak(data).view,
  isLoading: false,
  reload: noop,
});

const streakFailed = (failure) => ({
  load: { status: failure.status, error: failure },
  view: null,
  isLoading: false,
  reload: noop,
});

beforeEach(() => {
  state.value = null;
  state.streak = streakReady();
  state.streakArgs = [];
  state.anchorArgs = [];
});

describe('ConsumptionFrequencyPage (RF-57 y RF-58)', () => {
  it('encabezado con un solo h1, descripción y regreso a Progreso, sin <main> propio', () => {
    const html = render(ready());

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('Mi frecuencia de consumo</h1>');
    // RF-73: el regreso lleva a «Mi progreso», la entrada del módulo.
    expect(html).toContain('href="/app/estudiante/progreso"');
    expect(html).toContain('Volver a Progreso');
    expect(html).not.toContain('Volver al inicio');
    expect(html).not.toContain('<main');
  });

  it('con registros: gráfica, resumen, tendencia, estado e historial', () => {
    const html = render(ready());

    expect(html).toContain('Últimos 14 días');
    expect(html).toContain('Semana 2');
    expect(html).toContain('1,5');
    expect(html).toContain('Tu consumo disminuyó');
    expect(html).toContain('Variación: -64,3 %');
    expect(html).toContain('Comparado con la unidad anterior');
    expect(html).toContain('Valor provisional');
    expect(html).toContain('Último cálculo:');
    expect(html).toContain('Otras unidades');
    expect(html).toContain('Unidad 1');
  });

  it('unidad sin días reportados: «Sin datos suficientes», nunca 0 como promedio', () => {
    const html = render(
      ready({
        frecuencia_unidad: {
          id_unidad_temporal: UNIT_ID,
          nombre_unidad: 'Semana 1',
          promedio: null,
          dias_reportados: 0,
          dias_sin_reporte: 3,
          estado: 'NO_CALCULADA',
        },
        tendencia: trend('NO_CALCULADA', null, 'LINEA_BASE', 'DATOS_INSUFICIENTES'),
      }),
    );

    expect(html).toContain('Sin datos suficientes');
    expect(html).toContain('Tendencia aún no disponible');
    expect(html).toContain('Todavía no hay reportes suficientes');
    expect(html).not.toContain('Variación:');
  });

  it('incremento desde referencia cero: sin porcentaje inventado', () => {
    const html = render(ready({ tendencia: trend('INCREMENTO', null, 'LINEA_BASE') }));

    expect(html).toContain('Tu consumo aumentó');
    expect(html).toContain('Comparado con tu línea base');
    expect(html).not.toContain('Variación:');
    expect(html).toContain('Sin variación porcentual');
  });

  it('valor definitivo y aviso de desactualizado sin prometer un procesamiento', () => {
    const html = render(ready({ tipo_valor: 'DEFINITIVO', estado_indicador: 'DESACTUALIZADO' }));

    expect(html).toContain('Valor definitivo');
    expect(html).toContain('Tus resultados pueden no estar al día');
    expect(html).toContain('reportes más recientes');
    expect(html).not.toMatch(/procesamiento pendiente|se actualizarán/i);
  });

  it('registros excluidos por rango y sin fecha de cálculo', () => {
    const html = render(
      ready({ advertencias: ['REGISTROS_EXCLUIDOS_POR_RANGO'], fecha_ultimo_calculo: null }),
    );

    expect(html).toContain(
      'Se excluyeron algunos registros porque sus valores estaban fuera del rango permitido.',
    );
    expect(html).toContain('Todavía no hay un cálculo registrado de tu consumo.');
    expect(frequencyRegion(html)).not.toContain('Último cálculo:');
  });

  it('sin unidad disponible: aviso y sin resumen ni selector', () => {
    const html = render(
      ready({ frecuencia_unidad: null, tendencia: trend('NO_CALCULADA', null, null, 'DATOS_INSUFICIENTES') }),
    );

    expect(html).toContain('Todavía no hay una unidad disponible');
    expect(html).not.toContain('en curso');
    expect(html).not.toContain('Promedio de vapeos por día reportado');
    expect(html).not.toContain('<select');
  });

  it('respuesta real sin unidad ni cálculo: mensajes coherentes y gráfica de 14 días sin ceros', () => {
    const { view } = interpretFrequency(noUnitResponse());
    const html = render({ ...ready(), view, options: unitOptionsFrom(view) });

    // Sin unidad: ni «provisional» ni «unidad en curso», pero sí el aviso.
    expect(html).not.toContain('Valor provisional');
    expect(html).not.toContain('en curso');
    expect(html).toContain('Todavía no hay una unidad disponible');
    expect(html).toContain('consultar tu promedio y tu tendencia');
    // DESACTUALIZADO sin fecha: ausencia de cálculo, sin procesamiento pendiente.
    expect(html).toContain('Aún no hay resultados calculados');
    expect(html).not.toMatch(/procesamiento pendiente|se actualizarán|Estamos calculando/i);
    expect(frequencyRegion(html)).not.toContain('Último cálculo:');
    // Sin tarjetas de unidad ni tendencia, sin selector.
    expect(html).not.toContain('Tendencia</h2>');
    expect(html).not.toContain('<select');
    // La gráfica sigue: 14 días sin reporte, nunca 0.
    expect(html).toContain('Últimos 14 días');
    expect(html.split('data-mark="not-reported"')).toHaveLength(15);
    expect(html).not.toContain('data-mark="zero"');
    expect(html).not.toContain('0 vapeos');
  });

  it('selector con la unidad actual y solo las unidades que entregó el backend', () => {
    const html = render(ready());

    expect(html).toContain('<select');
    expect(html).toContain('Semana 2 (actual)');
    expect(html.match(/<option/g)).toHaveLength(2);
  });

  it('cargando: región de estado y sin datos', () => {
    const html = render({ ...ready(), view: null, isLoading: true, load: { status: L.LOADING, error: null } });

    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Cargando tu frecuencia de consumo');
    expect(html).not.toContain('Últimos 14 días');
  });

  it('401: redirige al inicio de sesión sin pintar la pantalla', () => {
    const html = render(failed(classifyFrequencyError(http(401, 'NO_AUTENTICADO'))));

    expect(html).not.toContain('Mi frecuencia de consumo');
  });

  it('403: acceso denegado sin datos ni reintento', () => {
    const html = render(failed(classifyFrequencyError(http(403, 'ROL_NO_PERMITIDO', 'secreto'))));

    expect(html).toContain('role="alert"');
    expect(html).toContain('No tienes acceso');
    expect(html).not.toContain('secreto');
    expect(html).not.toContain('Reintentar');
    expect(html).not.toContain('Últimos 14 días');
  });

  it('404 de unidad: mensaje claro y vuelta a la unidad actual', () => {
    const html = render(failed(classifyFrequencyError(http(404, 'UNIDAD_TEMPORAL_NO_ENCONTRADA'))));

    expect(html).toContain('No encontramos esa unidad');
    expect(html).toContain('Ver mi unidad actual');
  });

  it('error de red y respuesta inválida permiten reintentar', () => {
    const offline = render(failed(classifyFrequencyError({ status: null, codigo: 'SIN_CONEXION' })));
    const invalid = render(failed(invalidFrequencyResponse()));

    expect(offline).toContain('No hay conexión');
    expect(offline).toContain('Reintentar');
    expect(invalid).toContain('no pudimos interpretar');
    expect(invalid).toContain('Reintentar');
  });

  it('error del backend muestra su mensaje', () => {
    const html = render(failed(classifyFrequencyError(http(500, 'ERROR', 'Servicio caído.'))));

    expect(html).toContain('Servicio caído.');
  });

  it('botón de recarga manual', () => {
    expect(render(ready())).toContain('Actualizar');
  });
});

describe('privacidad del código de la feature', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const files = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return files(path);
      return /\.jsx?$/.test(name) && !/\.test\.jsx?$/.test(name) ? [path] : [];
    });

  it('no usa almacenamiento del navegador ni consola, y producción no importa datos de prueba', () => {
    for (const file of files(root)) {
      const source = readFileSync(file, 'utf8');
      if (file.includes('test-utils')) continue;

      expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB|console\./);
      expect(source).not.toContain('test-utils');
    }
  });
});

describe('ConsumptionFrequencyPage con la racha (RF-59)', () => {
  it('la tarjeta de racha aparece antes de la frecuencia y la tendencia', () => {
    const html = render(ready());
    const streak = html.indexOf('Racha sin vapear</h2>');

    expect(streak).toBeGreaterThan(-1);
    expect(streak).toBeLessThan(html.indexOf('Últimos 14 días'));
    expect(streak).toBeLessThan(html.indexOf('Tendencia</h2>'));
    expect(html).toContain('Tu racha de días sin vapear');
    expect(html.match(/<h1/g)).toHaveLength(1);
  });

  it('un error de la racha no oculta la frecuencia ni la tendencia', () => {
    state.streak = streakFailed(classifyStreakError({ status: 500, codigo: 'X', mensaje: 'Racha caída.', reintentable: true }));
    const html = render(ready());

    expect(html).toContain('Racha caída.');
    expect(html).toContain('Últimos 14 días');
    expect(html).toContain('Tu consumo disminuyó');
  });

  it('una respuesta inválida de la racha tampoco oculta la frecuencia', () => {
    state.streak = streakFailed(invalidStreakResponse());
    const html = render(ready());

    expect(html).toContain('no pudimos interpretar');
    expect(html).toContain('Últimos 14 días');
  });

  it('un error de la frecuencia no oculta la racha', () => {
    const html = render(failed(classifyFrequencyError(http(500, 'ERROR', 'Frecuencia caída.'))));

    expect(html).toContain('Frecuencia caída.');
    expect(html).toContain('Racha sin vapear</h2>');
    expect(html).toContain('5 días');
    expect(html).not.toContain('Últimos 14 días');
  });

  it('cargando una, la otra se muestra', () => {
    state.streak = { ...streakReady(), view: null, isLoading: true, load: { status: S.LOADING, error: null } };
    const html = render(ready());

    expect(html).toContain('Cargando tu racha');
    expect(html).toContain('Últimos 14 días');
  });

  it('la racha no depende de la unidad elegida: el hook no recibe la unidad', () => {
    const html = render({ ...ready(), selectedUnitId: 'otra-unidad' });

    expect(html).toContain('<select');
    expect(html).toContain('5 días');
    expect(state.streakArgs.every((args) => args.length === 0)).toBe(true);
  });

  it('un 401 de la racha redirige al inicio de sesión', () => {
    state.streak = streakFailed(classifyStreakError({ status: 401, codigo: 'NO_AUTENTICADO' }));

    expect(render(ready())).not.toContain('Mi frecuencia de consumo');
  });

  it('un 403 de la racha muestra acceso denegado sin el mensaje del backend', () => {
    state.streak = streakFailed(classifyStreakError({ status: 403, codigo: 'ROL_NO_PERMITIDO', mensaje: 'secreto' }));
    const html = render(ready());

    expect(html).toContain('No tienes acceso');
    expect(html).not.toContain('secreto');
    expect(html).toContain('Últimos 14 días');
  });
});

describe('ConsumptionFrequencyPage con el acceso a «Mis logros» (RF-72)', () => {
  it('enlaza a «Mis logros» con texto visible y sin consultar los logros', () => {
    const html = render(ready());

    expect(html).toMatch(/<a[^>]*href="\/app\/estudiante\/progreso\/logros"[^>]*>.*Ver mis logros.*<\/a>/);
    expect(html.match(/href="\/app\/estudiante\/progreso\/logros"/g)).toHaveLength(1);
    const source = readFileSync(fileURLToPath(new URL('./ConsumptionFrequencyPage.jsx', import.meta.url)), 'utf8');
    expect(source).not.toMatch(/consultarLogros|useAchievementsPage/);
  });

  it('el enlace se muestra aunque fallen la frecuencia y la racha, sin alterar sus consultas', () => {
    state.streak = streakFailed(classifyStreakError({ status: 500, codigo: 'X', mensaje: 'Racha caída.', reintentable: true }));
    const html = render(failed(classifyFrequencyError(http(500, 'X'))));

    expect(html).toContain('Ver mis logros');
    expect(html).toContain('Racha caída.');
    expect(state.streakArgs.every((args) => args.length === 0)).toBe(true);
  });
});

describe('ConsumptionFrequencyPage como destino del histórico de consumo (RF-73)', () => {
  const anchor = /<section id="historial-unidades" tabindex="-1"[^>]*aria-labelledby="historial-unidades-titulo"/;

  it('con unidades anteriores, el ancla envuelve la lista «Otras unidades»', () => {
    const html = render(ready());

    expect(html).toMatch(anchor);
    expect(html).toContain('Unidad 1');
    expect(html).toContain('Unidades con promedio calculado.');
  });

  it('sin unidades anteriores, el ancla existe con un texto propio y sin lista vacía', () => {
    const html = render(ready({ historial_unidades: [] }));
    const section = html.slice(html.indexOf('id="historial-unidades"'));

    expect(html).toMatch(anchor);
    expect(section).toContain('Todavía no hay otras unidades con promedio calculado.');
    expect(section).not.toContain('<ul');
  });

  it('pide desplazarse al ancla solo cuando la frecuencia está lista', () => {
    render(ready());
    render(failed(classifyFrequencyError(http(500, 'X'))));

    expect(state.anchorArgs).toEqual([[true], [false]]);
  });

  it('el ancla deja espacio para el encabezado fijo al desplazarse', () =>
    expect(render(ready())).toMatch(/id="historial-unidades"[^>]*scroll-mt-\[88px\]/));
});
