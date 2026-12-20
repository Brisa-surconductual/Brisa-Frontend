import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/*
 * C-ORG-6 y RF-77: el seguimiento administrativo (RF-128, RF-129, RF-142,
 * RF-145, RF-146 y RF-147) no depende de datos ficticios. No existe fuente
 * ni dato de demostración del seguimiento: el listado, la ficha y el
 * historial solo consultan la API. Las referencias sintéticas que usan
 * las secciones demostrativas de M06, M07 y M04 viven aisladas en
 * profileSectionDemoParticipants.js. Esta prueba fija ese aislamiento en
 * el código: cualquier fuente nueva o importación de demostración desde
 * el flujo real la rompe.
 */
const FEATURE = fileURLToPath(new URL('..', import.meta.url));

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return item.name === 'test-utils' ? [] : sources(path);
    return /\.(js|jsx)$/u.test(item.name) && !/\.test\./u.test(item.name) ? [path] : [];
  });
}

const FILES = sources(FEATURE).map((path) => ({
  path: relative(FEATURE, path).replaceAll('\\', '/'),
  code: readFileSync(path, 'utf8'),
}));

const codeOf = (path) => FILES.find((file) => file.path === path).code;

const importersOf = (module) =>
  FILES.filter(({ code }) => new RegExp(`(from\\s+|import\\()['"][^'"]*/${module}\\.js['"]`, 'u').test(code)).map(({ path }) => path);

const importsOf = (code) => [...code.matchAll(/(?:from\s+|import\()['"]([^'"]+)['"]/gu)].map(([, specifier]) => specifier);

// Archivos de ejecución del seguimiento real (listado, ficha e historial).
const TRACKING_RUNTIME = Object.freeze([
  'data/trackingSource.js',
  'api/seguimientoParticipantesApi.js',
  'pages/ParticipantTrackingPage/hooks/useParticipantTracking.js',
  'pages/ParticipantTrackingProfilePage/hooks/useParticipantTrackingProfile.js',
  'pages/ParticipantTrackingProfilePage/hooks/useAlertHistory.js',
]);

// Módulos de demostración del seguimiento retirados: no deben volver.
const REMOVED = Object.freeze([
  'data/trackingDemoData.js',
  'data/trackingDemoSource.js',
  'data/trackingDemoQuery.js',
  'utils/trackingDemoScenario.js',
  'utils/profileDemoScenario.js',
  'utils/alertHistoryDemoScenario.js',
]);

describe('Seguimiento administrativo sin datos ficticios (C-ORG-6, RF-77)', () => {
  it('no existe fuente, dato ni escenario de demostración del seguimiento', () => {
    for (const path of REMOVED) expect(existsSync(join(FEATURE, path)), path).toBe(false);
    expect(FILES.filter(({ path }) => /(^|\/)(tracking|profile|alertHistory)Demo/u.test(path))).toEqual([]);
  });

  it('ningún archivo de ejecución importa trackingDemoData ni trackingDemoSource', () => {
    expect([...importersOf('trackingDemoData'), ...importersOf('trackingDemoSource')]).toEqual([]);
  });

  it('la fuente real no carga módulos de forma dinámica', () => {
    expect(codeOf('data/trackingSource.js')).not.toMatch(/import\(/u);
  });

  // Solo se admite la bandera cohortDemoMode.js: decide «no disponible», no aporta datos.
  it('el flujo real del seguimiento no importa ningún módulo de demostración', () => {
    for (const path of TRACKING_RUNTIME) {
      const demo = importsOf(codeOf(path)).filter((specifier) => /Demo/u.test(specifier) && !/\/cohortDemoMode\.js$/u.test(specifier));
      expect(demo, path).toEqual([]);
    }
  });

  it('las referencias sintéticas solo las usan las secciones demostrativas de M06, M07 y M04', () => {
    expect(importersOf('profileSectionDemoParticipants').sort()).toEqual([
      'data/engagementDemoSource.js',
      'data/temporalLocationDemoSource.js',
    ]);
    expect(importsOf(codeOf('data/profileSectionDemoParticipants.js'))).toEqual([
      '../types/participantTracking.js',
      './cohortDemoSource.js',
    ]);
  });

  it('ninguna página, componente, api ni servicio importa una fuente o dato de demostración', () => {
    const offenders = FILES.filter(({ path }) => !path.startsWith('data/') && !path.startsWith('utils/'))
      .filter(({ code }) => /from\s+['"][^'"]*Demo(Data|Source)\.js['"]/u.test(code))
      .map(({ path }) => path);

    expect(offenders).toEqual([]);
  });
});
