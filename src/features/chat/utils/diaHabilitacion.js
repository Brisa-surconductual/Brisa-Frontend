// Las conversaciones se habilitan a las 00:00 de Colombia.
const FORMATO_DIA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: 'numeric',
  month: 'long',
});

// RF-24/RF-22: día legible («9 de diciembre») en que se habilita algo, o null
// si el backend no pudo estimarlo (o no es una fecha válida).
export function diaHabilitacion(iso) {
  if (!iso) return null;
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? null : FORMATO_DIA.format(fecha);
}
