import { iniciarSesionConversacional } from '../../api/sesion/iniciarSesionConversacional.js';
import { MODULO_ORIGEN_SOS } from '../../types/sos.js';
import { mapInicioSesion } from '../sesionConversacional.js';

import { contextoRetornoSeguro } from './contextoOrigenSos.js';

export const STUDENT_HOME_PATH = '/app/estudiante';
export const CHAT_SESSION_PATH = '/app/estudiante/chat/sesion';

export const TIPO_RETORNO_SOS = Object.freeze({
  // RF-43 v2.0: había una sesión de terapia en pausa. El estudiante elige
  // retomarla (POST /chat/sesiones/iniciar, RF-32) o volver a `ruta`
  // («Ahora no»), y la sesión sigue PAUSADA.
  ELEGIR_REANUDACION: 'ELEGIR_REANUDACION',
  // Sin sesión pausada: ruta interna validada del área del estudiante.
  RUTA: 'RUTA',
});

/*
 * Ruta que no retoma la sesión de terapia. Las pantallas del chat la
 * retoman al abrirse (ChatEntryPage llama a /iniciar; la conversación pide
 * su nodo), así que, si el estudiante venía del chat, vuelve al inicio.
 * La usan «Ahora no» y el 409 INTERVENCION_EN_CURSO.
 */
const rutaSinReanudar = (retorno) =>
  !retorno || retorno.modulo === MODULO_ORIGEN_SOS.CHAT
    ? STUDENT_HOME_PATH
    : retorno.ruta;

/*
 * RF-43: a dónde vuelve el estudiante. Manda lo que devolvió el backend al
 * finalizar (`contexto_retorno`, `sesion_pausada`); si no llegó (cierre
 * fallido o estado desconocido), lo que se conoce de la activación. Toda
 * ruta se valida: nunca una URL externa ni de otra área.
 *
 * Con una sesión pausada se ofrece retomarla, venga de donde venga el
 * estudiante; la decisión es suya.
 *
 * `otraIntervencionAbierta` (409 INTERVENCION_EN_CURSO al activar): sigue
 * abierta otra intervención SOS, que el cliente no toca. Volver al chat
 * llamaría a /iniciar mientras está activa, así que se usa la misma ruta
 * sin reanudar.
 */
export function decidirRetornoSos({
  resultado = null,
  intervencion = null,
  contexto = null,
  otraIntervencionAbierta = false,
} = {}) {
  const retorno =
    contextoRetornoSeguro(resultado?.contextoRetorno) ??
    contextoRetornoSeguro(contexto);
  const pausada =
    resultado?.sesionPausada ?? intervencion?.sesionPausada ?? null;

  if (pausada) {
    return Object.freeze({
      tipo: TIPO_RETORNO_SOS.ELEGIR_REANUDACION,
      idSesion: pausada.idSesion,
      idNodo: pausada.idNodoActual ?? null,
      ruta: rutaSinReanudar(retorno),
    });
  }

  return Object.freeze({
    tipo: TIPO_RETORNO_SOS.RUTA,
    ruta: otraIntervencionAbierta
      ? rutaSinReanudar(retorno)
      : (retorno?.ruta ?? STUDENT_HOME_PATH),
  });
}

// RF-32: /iniciar debe devolver la misma sesión y, si se conoce, el mismo
// nodo en que quedó pausada.
export function verificarReanudacion(modelo, { idSesion, idNodo }) {
  const mismaSesion = modelo?.sesion?.idSesion === idSesion;
  const mismoNodo =
    idNodo === null || modelo?.conversacion?.nodo?.idNodo === idNodo;

  return Object.freeze({
    mismaSesion,
    mismoNodo,
    exacta: mismaSesion && mismoNodo,
  });
}

/*
 * RF-32: retoma la sesión pausada con POST /chat/sesiones/iniciar (la
 * lógica de reanudación es la del backend; aquí no se crea nada) y
 * comprueba el resultado. Si /iniciar falla, el error sube tal cual.
 */
export async function reanudarSesionPausada(
  decision,
  { iniciar = iniciarSesionConversacional, mapear = mapInicioSesion } = {},
) {
  const modelo = mapear(await iniciar());

  return Object.freeze({
    modelo,
    destino: `${CHAT_SESSION_PATH}/${modelo.sesion.idSesion}`,
    ...verificarReanudacion(modelo, decision),
  });
}
