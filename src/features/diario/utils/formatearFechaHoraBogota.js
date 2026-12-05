const FORMATO_BOGOTA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'long',
  timeStyle: 'short',
});

// Marcas UTC del servidor (RF-44) en la hora de Colombia, no la del dispositivo.
export function formatearFechaHoraBogota(iso) {
  const fecha = new Date(iso);

  return Number.isNaN(fecha.getTime()) ? '' : FORMATO_BOGOTA.format(fecha);
}
