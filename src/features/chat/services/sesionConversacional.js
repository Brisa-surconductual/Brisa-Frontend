import { API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { CHAT_CLIENT_ERROR, CHAT_ERROR_CODE } from '../types/chatErrorCodes.js';
import { ESTADO_SESION } from '../types/estadosChat.js';

import { diaHabilitacion } from '../utils/diaHabilitacion.js';

import { mapNodoActual } from './nodoActual.js';

const MENSAJE_SIN_CONEXION =
  'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
const MENSAJE_GENERICO =
  'No fue posible iniciar tu sesión de chat. Inténtalo de nuevo.';

// RF-32: `recuperada_desde_historial`. Aviso de interfaz, no clínico.
export const MENSAJE_RECUPERADA_DESDE_HISTORIAL =
  'BRISA recuperó el último punto válido de tu conversación.';

// RF-32: `nodo_actual` de /iniciar (snake_case) al mismo modelo que da
// RF-26 (`mapNodoActual`). El nodo lo eligió el backend: no se toca.
// `disponibilidad` también se conserva (RF-24: nodo en espera).
const conversacionDeInicio = (sesion, nodo) =>
  mapNodoActual({
    idSesion: sesion.id_sesion,
    estadoSesion: sesion.estado_actual,
    nodo: {
      idNodo: nodo.id_nodo,
      tipoNodo: nodo.tipo_nodo,
      orden: nodo.orden ?? null,
      esTerminal: nodo.es_terminal,
      disponibilidad: nodo.disponibilidad && {
        habilitado: nodo.disponibilidad.habilitado,
        habilitaAprox: nodo.disponibilidad.habilita_aprox,
      },
      bloques: nodo.bloques,
      entrada: nodo.entrada,
    },
  });

// RF-32: `historial_reciente` tiene la forma de la página del GET del
// historial; se conserva con esas claves para mapearla con `mapHistorial`,
// igual que la página que llega por GET. Sin `items` no hay página.
function paginaDeInicio(historial) {
  if (!Array.isArray(historial?.items)) return null;

  return Object.freeze({
    items: Object.freeze([...historial.items]),
    hay_mas: historial.hay_mas === true,
    siguiente_cursor: historial.siguiente_cursor ?? null,
  });
}

const enteroONull = (valor) => (Number.isInteger(valor) ? valor : null);

// Contrato 3: respuesta del backend → modelo de la interfaz.
// `tipo_dependencia` y `tipo_craving` se descartan a propósito: el perfil
// clínico nunca se muestra ni se conserva en el cliente (RF-24B / RF-26B).
export function mapInicioSesion(data) {
  const { sesion, nodo_actual: nodo, ubicacion_temporal: ubicacion } = data;

  return Object.freeze({
    reanudada: data.reanudada === true,
    // RF-32: el backend reparó el puntero desde el historial.
    recuperadaDesdeHistorial: data.recuperada_desde_historial === true,
    // El árbol vigente ya se completó: la sesión solo se consulta.
    completada: sesion.estado_actual === ESTADO_SESION.COMPLETADA,
    sesion: Object.freeze({
      idSesion: sesion.id_sesion,
      modalidadActiva: sesion.modalidad_activa,
      estadoActual: sesion.estado_actual,
      fechaInicio: sesion.fecha_inicio,
      fechaUltimaInteraccion: sesion.fecha_ultima_interaccion,
      // RF-30 / RF-32: última secuencia confirmada.
      ultimaSecuencia: enteroONull(sesion.ultima_secuencia),
    }),
    // RF-26 / RF-32: el nodo vigente con el contrato actual.
    conversacion: conversacionDeInicio(sesion, nodo),
    historialReciente: paginaDeInicio(data.historial_reciente),
    ubicacionTemporal: ubicacion
      ? Object.freeze({
          nombreUnidad: ubicacion.nombre_unidad,
          finalizadoPrograma: ubicacion.finalizado_programa === true,
        })
      : null,
    // Con la unidad al día: cuándo se abre la siguiente, o fin del programa.
    siguienteUnidad: data.siguiente_unidad
      ? Object.freeze({
          nombre: data.siguiente_unidad.nombre_unidad,
          fechaApertura: data.siguiente_unidad.fecha_apertura,
        })
      : null,
    programaCompletado: data.programa_completado === true,
  });
}

// Qué sigue tras terminar una conversación. `idSesion`: la terminada; si
// /iniciar entregó otra en curso, la siguiente unidad ya está abierta.
export function avanceTrasCompletar(modelo, idSesion) {
  if (!modelo) return null;
  const disponible =
    modelo.sesion?.idSesion !== idSesion && modelo.completada !== true;
  if (!disponible && !modelo.siguienteUnidad && !modelo.programaCompletado) {
    return null;
  }
  return Object.freeze({
    disponible,
    siguienteUnidad: modelo.siguienteUnidad,
    programaCompletado: modelo.programaCompletado,
  });
}

// Título y texto de una conversación terminada, según el avance (o null).
export function describirAvance(avance) {
  if (avance?.programaCompletado) {
    return {
      titulo: '¡Completaste el programa!',
      texto:
        'Terminaste todas las unidades y tus respuestas quedaron guardadas. Gracias por tu constancia.',
    };
  }

  const guardadas = 'Tus respuestas quedaron guardadas.';
  const titulo = '¡Terminaste esta unidad!';

  if (avance?.disponible) {
    return {
      titulo,
      texto: `${guardadas} Tu siguiente unidad ya está abierta.`,
    };
  }

  const unidad = avance?.siguienteUnidad;
  const dia = diaHabilitacion(unidad?.fechaApertura);

  return {
    titulo,
    texto: dia
      ? `${guardadas} La siguiente unidad, «${unidad.nombre}», se abre el ${dia}.`
      : guardadas,
  };
}

// Qué muestra y qué permite la pantalla de error.
// El `message` del backend se muestra tal cual (contrato 1.3).
export function describirErrorInicio(error) {
  const codigo = error?.codigo;
  const status = error?.status ?? null;
  const mensajeBackend = error?.mensaje?.trim() ?? '';

  if (codigo === API_ERROR_CLIENTE.SIN_CONEXION) {
    return {
      mensaje: MENSAJE_SIN_CONEXION,
      reintentable: true,
      requiereLogin: false,
    };
  }

  // El guard de sesión puede responder 401 sin `codigo`.
  if (codigo === 'NO_AUTENTICADO' || status === 401) {
    return {
      mensaje: mensajeBackend || 'Debe iniciar sesión para acceder al chat.',
      reintentable: false,
      requiereLogin: true,
    };
  }

  // La primera unidad aún no empieza: no es un fallo.
  if (codigo === 'UNIDAD_NO_INICIADA') {
    const dia = diaHabilitacion(error.detalles?.habilita_aprox);
    return {
      mensaje: dia
        ? `Tu primera unidad se abre el ${dia}.`
        : mensajeBackend || 'Tu primera unidad todavía no se abre.',
      reintentable: false,
      requiereLogin: false,
      enEspera: true,
    };
  }

  const definicion = CHAT_ERROR_CODE[codigo];
  const reintentable =
    codigo === CHAT_CLIENT_ERROR.RESPUESTA_INVALIDA ||
    (definicion ? definicion.reintentable : status !== null && status >= 500);

  return {
    mensaje: mensajeBackend || MENSAJE_GENERICO,
    reintentable,
    requiereLogin: false,
  };
}

// RF-37: un error de /iniciar con el `mensaje` y el `reintentable` que le
// corresponden, para mostrarlo en la conversación con ApiErrorMessage.
// Reutiliza `describirErrorInicio`: no hay otro catálogo ni otros textos.
export function errorInicioParaConversacion(error) {
  const { mensaje, reintentable } = describirErrorInicio(error);

  return Object.freeze({
    status: error?.status ?? null,
    codigo: typeof error?.codigo === 'string' ? error.codigo : 'DESCONOCIDO',
    mensaje,
    campo: null,
    reintentable,
    ...(error?.requestId ? { requestId: error.requestId } : {}),
  });
}
