/*
 * Datos SINTÉTICOS para pruebas de RF-72 (C-ORG-6). No se importan desde
 * código de producción. La condición técnica lleva una marca para
 * comprobar que nunca llega a la pantalla.
 */

export const CONDITION_MARK = 'CONDICION_TECNICA_SINTETICA';

export function achievedItem(codigo, fecha = '2026-11-22', overrides = {}) {
  return {
    codigo,
    nombre: `Logro ${codigo}`,
    descripcion: `Descripción sintética de ${codigo}.`,
    alcanzado: true,
    fecha_cumplimiento: fecha,
    condicion: `${CONDITION_MARK} ${codigo} >= 7`,
    ...overrides,
  };
}

export function pendingItem(codigo, overrides = {}) {
  return {
    codigo,
    nombre: `Logro ${codigo}`,
    descripcion: `Descripción sintética de ${codigo}.`,
    alcanzado: false,
    fecha_cumplimiento: null,
    condicion: null,
    ...overrides,
  };
}

// Totales calculados sobre la lista, como los entrega el backend.
export function achievementsResponse(logros) {
  return {
    total_catalogo: logros.length,
    total_alcanzados: logros.filter((item) => item.alcanzado).length,
    logros,
  };
}

// Tres alcanzados y tres pendientes (catálogo LOG-01 a LOG-06).
export const mixedAchievements = () =>
  achievementsResponse([
    achievedItem('LOG-01', '2026-11-22'),
    achievedItem('LOG-02', '2026-12-01'),
    pendingItem('LOG-03'),
    achievedItem('LOG-04', '2026-12-07'),
    pendingItem('LOG-05'),
    pendingItem('LOG-06'),
  ]);

export const noneAchieved = () =>
  achievementsResponse(
    ['LOG-01', 'LOG-02', 'LOG-03', 'LOG-04', 'LOG-05', 'LOG-06'].map((code) => pendingItem(code)),
  );

export const emptyCatalog = () => achievementsResponse([]);
