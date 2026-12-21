/*
 * Escenario propio del panel principal de demostración
 * (VITE_M08_DASHBOARD_SCENARIO). Solo lo usa la fuente de demostración
 * del panel, que no llega al build de producción.
 *
 * - normal (predeterminado): las vistas de M-06 y M-07 se comportan
 *   según su propio escenario (VITE_M08_NARRATIVE_AGGREGATE_SCENARIO,
 *   VITE_M08_NOTIFICATIONS_AGGREGATE_SCENARIO);
 * - caida-tras-carga: la primera consulta de cada una de esas vistas
 *   responde con normalidad y las siguientes fallan, para comprobar que
 *   el panel conserva la última versión válida al pulsar «Actualizar
 *   panel».
 *
 * La vista conductual (RF-132) no tiene demostración (RF-78): en este
 * modo su sección indica que no está disponible.
 */
export const DASHBOARD_DEMO_SCENARIO = Object.freeze({
  NORMAL: 'normal',
  OUTAGE_AFTER_LOAD: 'caida-tras-carga',
});

export function getDashboardDemoScenario(env = import.meta.env) {
  const scenario = env.VITE_M08_DASHBOARD_SCENARIO;

  return Object.values(DASHBOARD_DEMO_SCENARIO).includes(scenario)
    ? scenario
    : DASHBOARD_DEMO_SCENARIO.NORMAL;
}
