const PARTES_DIA = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const TITULO_DIA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'full',
});
const HORA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  timeStyle: 'short',
});

// `null` daría 1970: se trata como fecha ilegible.
function leerFecha(iso) {
  const fecha = new Date(iso ?? NaN);

  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

// AAAA-MM-DD en Colombia, sin importar la zona del dispositivo (RF-47).
function claveDia(fecha) {
  const partes = Object.fromEntries(
    PARTES_DIA.formatToParts(fecha).map(({ type, value }) => [type, value]),
  );

  return `${partes.year}-${partes.month}-${partes.day}`;
}

export function horaBogota(iso) {
  const fecha = leerFecha(iso);

  return fecha ? HORA.format(fecha) : '';
}

// Agrupa entradas contiguas del mismo día; conserva el orden del servidor.
export function agruparPorDia(entradas) {
  const grupos = [];

  for (const entrada of entradas) {
    const fecha = leerFecha(entrada.fechaHoraRegistro);
    const dia = fecha ? claveDia(fecha) : '';
    const ultimo = grupos.at(-1);

    if (ultimo?.dia === dia) ultimo.entradas.push(entrada);
    else {
      grupos.push({
        dia,
        titulo: fecha ? TITULO_DIA.format(fecha) : 'Fecha no disponible',
        entradas: [entrada],
      });
    }
  }

  return grupos;
}
