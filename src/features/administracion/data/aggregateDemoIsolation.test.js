import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/*
 * C-ORG-6 y RF-78: la vista agregada conductual (RF-132), la evolución
 * temporal (RF-141), el resumen conductual del panel (RF-140) y la
 * exportación de indicadores (RF-144) no dependen de datos ficticios. Solo
 * consultan la API; en el modo de demostración no consultan ni simulan
 * nada. Las demostraciones de M-06 y M-07 (RF-133, RF-134) se conservan.
 * Esta prueba fija ese aislamiento en el código.
 */
const FEATURE = fileURLToPath(new URL('..', import.meta.url));

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory())
      return item.name === 'test-utils' ? [] : sources(path);
    return /\.(js|jsx)$/u.test(item.name) && !/\.test\./u.test(item.name)
      ? [path]
      : [];
  });
}

const FILES = sources(FEATURE).map((path) => ({
  path: relative(FEATURE, path).replaceAll('\\', '/'),
  code: readFileSync(path, 'utf8'),
}));

const codeOf = (path) => FILES.find((file) => file.path === path).code;
const importsOf = (code) =>
  [...code.matchAll(/(?:from\s+|import\()['"]([^'"]+)['"]/gu)].map(
    ([, specifier]) => specifier,
  );

// Módulos de demostración retirados por RF-78: no deben volver.
const REMOVED = Object.freeze([
  'data/behavioralAggregateDemoData.js',
  'data/behavioralAggregateDemoSource.js',
  'utils/behavioralAggregateDemoScenario.js',
  'data/cohortEvolutionDemoData.js',
  'data/cohortEvolutionDemoSource.js',
  'utils/cohortEvolutionDemoScenario.js',
  'data/cohortExportDemoSource.js',
  'utils/cohortExportDemoScenario.js',
  'services/cohortExportProjection.js',
]);

// Archivos de ejecución de RF-132, RF-141 y RF-144.
const REAL_RUNTIME = Object.freeze([
  'data/behavioralAggregateSource.js',
  'data/cohortEvolutionSource.js',
  'data/cohortExportSource.js',
  'api/vistasAgregadasApi.js',
  'pages/CohortAggregatePage/hooks/useCohortAggregate.js',
  'pages/CohortEvolutionPage/hooks/useCohortEvolution.js',
  'services/behavioralAggregateResponse.js',
  'services/cohortEvolutionResponse.js',
]);

describe('Vista agregada y evolución sin datos ficticios (C-ORG-6, RF-78)', () => {
  it('no existe fuente, dato ni escenario de demostración de RF-132, RF-141 ni RF-144', () => {
    for (const path of REMOVED)
      expect(existsSync(join(FEATURE, path)), path).toBe(false);
    expect(
      FILES.filter(({ path }) =>
        /(^|\/)(behavioralAggregate|cohortEvolution|cohortExport)Demo/u.test(
          path,
        ),
      ),
    ).toEqual([]);
  });

  it('el flujo real no importa ningún módulo de demostración ni de pruebas', () => {
    for (const path of REAL_RUNTIME) {
      // cohortDemoMode.js solo lee la bandera del modo; no tiene datos.
      const demo = importsOf(codeOf(path)).filter(
        (specifier) =>
          /Demo|test-utils/u.test(specifier) &&
          !specifier.endsWith('/cohortDemoMode.js'),
      );
      expect(demo, path).toEqual([]);
    }
  });

  it('las fuentes reales no cargan módulos de forma dinámica', () => {
    for (const path of [
      'data/behavioralAggregateSource.js',
      'data/cohortEvolutionSource.js',
      'data/cohortExportSource.js',
    ]) {
      expect(codeOf(path), path).not.toMatch(/import\(/u);
    }
  });

  it('ningún archivo de ejecución importa los fixtures de test-utils', () => {
    expect(
      FILES.filter(({ code }) =>
        importsOf(code).some((specifier) => /test-utils/u.test(specifier)),
      ).map(({ path }) => path),
    ).toEqual([]);
  });

  it('el panel solo carga la demostración propia y conserva M-06 y M-07', () => {
    const dashboard = importsOf(codeOf('data/cohortDashboardSource.js'));

    expect(dashboard).toContain('./cohortDashboardDemoSource.js');
    expect(dashboard).not.toContain('./behavioralAggregateDemoSource.js');
    for (const path of [
      'data/narrativeAggregateSource.js',
      'data/notificationAggregateSource.js',
    ]) {
      expect(codeOf(path), path).toMatch(/import\('\.\/\w+DemoSource\.js'\)/u);
    }
  });
});
