// Fechas de calendario (AAAA-MM-DD) y meses (AAAA-MM). Se operan en UTC para
// que la zona horaria no las corra un día.
const MS_POR_DIA = 24 * 60 * 60 * 1000;

const formato = (opciones) =>
  new Intl.DateTimeFormat('es-CO', { ...opciones, timeZone: 'UTC' });

const CORTA = formato({
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const LARGA = formato({ dateStyle: 'full' });
const MES = formato({ month: 'long', year: 'numeric' });

const instante = (fecha) => Date.parse(`${fecha}T00:00:00Z`);
const aFecha = (ms) => new Date(ms).toISOString().slice(0, 10);

export const DIAS_SEMANA = Object.freeze([
  Object.freeze({ corto: 'L', nombre: 'lunes' }),
  Object.freeze({ corto: 'M', nombre: 'martes' }),
  Object.freeze({ corto: 'X', nombre: 'miércoles' }),
  Object.freeze({ corto: 'J', nombre: 'jueves' }),
  Object.freeze({ corto: 'V', nombre: 'viernes' }),
  Object.freeze({ corto: 'S', nombre: 'sábado' }),
  Object.freeze({ corto: 'D', nombre: 'domingo' }),
]);

// Rechaza también los días que no existen (2026-02-31).
export function esFecha(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor ?? '')) return false;
  const ms = instante(valor);
  return !Number.isNaN(ms) && aFecha(ms) === valor;
}

// Día de hoy en la zona horaria de la persona.
export function hoy(ahora = new Date()) {
  return aFecha(
    Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()),
  );
}

export const mesDe = (fecha) => fecha.slice(0, 7);

export const sumarDias = (fecha, dias) =>
  aFecha(instante(fecha) + dias * MS_POR_DIA);

export function sumarMeses(mes, meses) {
  const [anio, numero] = mes.split('-').map(Number);
  return mesDe(aFecha(Date.UTC(anio, numero - 1 + meses, 1)));
}

// Casillas del mes: `null` para los huecos antes del día 1 (semana desde lunes).
export function casillasDelMes(mes) {
  const [anio, numero] = mes.split('-').map(Number);
  const huecos = (new Date(Date.UTC(anio, numero - 1, 1)).getUTCDay() + 6) % 7;
  const dias = new Date(Date.UTC(anio, numero, 0)).getUTCDate();

  return [
    ...Array.from({ length: huecos }, () => null),
    ...Array.from({ length: dias }, (_, i) => sumarDias(`${mes}-01`, i)),
  ];
}

export const fechaCorta = (fecha) => CORTA.format(instante(fecha));
export const fechaLarga = (fecha) => LARGA.format(instante(fecha));
export const nombreMes = (mes) => MES.format(instante(`${mes}-01`));

export function describirRango(desde, hasta) {
  if (!desde && !hasta) return '';
  if (!hasta) return `Desde ${fechaCorta(desde)}`;
  if (!desde) return `Hasta ${fechaCorta(hasta)}`;
  return desde === hasta
    ? fechaCorta(desde)
    : `${fechaCorta(desde)} – ${fechaCorta(hasta)}`;
}

// Segundo clic del rango: los días se pueden elegir en cualquier orden.
export function rangoEntre(a, b) {
  return a <= b ? { desde: a, hasta: b } : { desde: b, hasta: a };
}
