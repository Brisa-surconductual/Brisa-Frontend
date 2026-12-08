// Unidad temporal de un flujo grupal. Cada nodo guarda el número de día dentro
// de la unidad (1 = primer día), no una fecha: aquí se convierte entre ambos.
// Las fechas son de calendario (AAAA-MM-DD, plantilla del cronograma): se
// operan en UTC para que la zona horaria no las corra un día.
const MS_POR_DIA = 24 * 60 * 60 * 1000;

const FORMATO_DIA = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const soloFecha = (valor) =>
  typeof valor === 'string' ? valor.slice(0, 10) : '';

const instante = (fecha) => Date.parse(`${fecha}T00:00:00Z`);

function fechaLegible(fecha) {
  const ms = instante(fecha);
  return Number.isNaN(ms) ? '' : FORMATO_DIA.format(ms);
}

export function mapUnidades(filas) {
  return filas.map(({ cronograma, unidad }) =>
    Object.freeze({
      id: unidad.idUnidadTemporal,
      nombre: unidad.nombreUnidadTemporal,
      orden: unidad.orden ?? null,
      fechaInicio: soloFecha(unidad.fechaInicio),
      fechaFin: soloFecha(unidad.fechaFin),
      idCronograma: cronograma.idCronograma,
      nombreCronograma: cronograma.nombreCronograma ?? 'Cronograma',
    }),
  );
}

export const buscarUnidad = (unidades, id) =>
  (id && (unidades ?? []).find((unidad) => unidad.id === id)) || null;

// Número de días de la unidad, ambos extremos incluidos (8 al 15 = 8 días).
export function diasDeUnidad(unidad) {
  return diaDeFecha(unidad, unidad?.fechaFin) ?? 0;
}

// Fecha → número de día (puede quedar fuera de la unidad; se valida aparte).
export function diaDeFecha(unidad, fecha) {
  const dia = (instante(fecha) - instante(unidad?.fechaInicio)) / MS_POR_DIA;
  return Number.isInteger(dia) ? dia + 1 : null;
}

// Número de día → fecha AAAA-MM-DD ('' si no se puede calcular).
export function fechaDeDia(unidad, dia) {
  if (dia === '' || dia === null || dia === undefined) return '';
  const ms = instante(unidad?.fechaInicio) + (Number(dia) - 1) * MS_POR_DIA;
  return Number.isNaN(new Date(ms).getTime())
    ? ''
    : new Date(ms).toISOString().slice(0, 10);
}

export function etiquetaDia(unidad, dia) {
  if (dia === null || dia === undefined) return 'Sin día asignado';
  const fecha = unidad ? fechaLegible(fechaDeDia(unidad, dia)) : '';
  return fecha ? `Día ${dia} · ${fecha}` : `Día ${dia}`;
}

export function rangoUnidad(unidad) {
  return `${fechaLegible(unidad.fechaInicio)} al ${fechaLegible(unidad.fechaFin)}`;
}

export function describirUnidad(unidad) {
  const orden = unidad.orden === null ? '' : `Unidad ${unidad.orden} · `;
  return `${unidad.nombreCronograma} · ${orden}${unidad.nombre} (${rangoUnidad(unidad)})`;
}

// Nodos agrupados por día, en orden; los que no tienen día van al final.
export function agruparPorDia(nodos, unidad) {
  const grupos = new Map();
  for (const nodo of nodos) {
    const dia = nodo.diaUnidad ?? null;
    if (!grupos.has(dia)) grupos.set(dia, []);
    grupos.get(dia).push(nodo);
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([dia, delDia]) => ({
      dia,
      titulo: etiquetaDia(unidad, dia),
      nodos: delDia,
    }));
}
