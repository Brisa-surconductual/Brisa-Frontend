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
import { FREQUENCY_LOAD_STATUS as L } from '../../types/consumptionFrequency.js';

import { ConsumptionFrequencyPage } from './index.js';

const state = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useConsumptionFrequencyPage.js', () => ({
  useConsumptionFrequencyPage: () => state.value,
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

function render(value) {
  state.value = value;
  return renderToStaticMarkup(
    <MemoryRouter>
      <ConsumptionFrequencyPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.value = null;
});

describe('ConsumptionFrequencyPage (RF-57 y RF-58)', () => {
  it('encabezado con un solo h1, descripción y regreso al inicio, sin <main> propio', () => {
    const html = render(ready());

    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('Mi frecuencia de consumo</h1>');
    expect(html).toContain('href="/app/estudiante"');
    expect(html).toContain('Volver al inicio');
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
    expect(html).not.toContain('Último cálculo:');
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
    expect(html).not.toContain('Último cálculo:');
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
