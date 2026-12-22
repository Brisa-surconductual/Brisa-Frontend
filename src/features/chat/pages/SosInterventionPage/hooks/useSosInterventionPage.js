import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';

import { recordarInicioSesion } from '../../../services/inicioSesionReciente.js';
import { errorInicioParaConversacion } from '../../../services/sesionConversacional.js';
import {
  descartarIntervencionSos,
  intervencionSosActual,
  solicitarIntervencionSos,
} from '../../../services/sos/intervencionSosActual.js';
import { marcarToqueSos } from '../../../services/sos/medicionSos.js';
import {
  STUDENT_HOME_PATH,
  TIPO_RETORNO_SOS,
  decidirRetornoSos,
  reanudarSesionPausada,
} from '../../../services/sos/retornoSos.js';
import { RELOJ_NAVEGADOR } from '../../../services/sos/tiempoSos.js';
import {
  ACCION_ERROR_ENVIO_SOS,
  CODIGO_ERROR_SOS,
  FASE_SOS,
} from '../../../types/sos.js';

const LOGIN_PATH = '/login';

// Cada cuánto se recalcula la cuenta (el valor sale siempre del límite).
const INTERVALO_TICK_MS = 250;

export const ESTADO_RETORNO = Object.freeze({
  INACTIVO: 'INACTIVO',
  REANUDANDO: 'REANUDANDO',
  // /iniciar no devolvió la misma sesión o el mismo nodo.
  NO_EXACTO: 'NO_EXACTO',
  ERROR: 'ERROR',
});

const RETORNO_INACTIVO = Object.freeze({ estado: ESTADO_RETORNO.INACTIVO });

const ESTADO_SIN_INTERVENCION = Object.freeze({
  fase: FASE_SOS.SIN_INTERVENCION,
  intervencion: null,
  restanteMs: null,
  nodo: null,
  secuencia: 0,
  enviando: false,
  errorEnvio: null,
  accionErrorEnvio: null,
  cargandoNodo: false,
  errorNodo: null,
  resultado: null,
  estadoDesconocido: false,
  error: null,
  requiereLogin: false,
});

const suscribirVacio = () => () => {};
const leerVacio = () => ESTADO_SIN_INTERVENCION;

export function useSosInterventionPage() {
  const navigate = useNavigate();
  const tituloRef = useRef(null);
  const outcomeRef = useRef(null);
  const errorRef = useRef(null);
  // Un solo /iniciar aunque «Retomar» se pulse dos veces antes de pintar.
  const reanudandoRef = useRef(false);
  const [controlador, setControlador] = useState(() => intervencionSosActual());
  const [retorno, setRetorno] = useState(RETORNO_INACTIVO);
  const estado = useSyncExternalStore(
    controlador ? controlador.suscribir : suscribirVacio,
    controlador ? controlador.leer : leerVacio,
    controlador ? controlador.leer : leerVacio,
  );
  const { fase } = estado;
  const enCurso = fase === FASE_SOS.EN_CURSO;

  // Medición: la interfaz SOS ya está pintada (siguiente cuadro).
  useEffect(() => {
    if (!controlador || typeof requestAnimationFrame !== 'function') {
      return undefined;
    }

    const id = requestAnimationFrame(() => controlador.marcarInterfaz());

    return () => cancelAnimationFrame(id);
  }, [controlador]);

  // RF-43: la cuenta se recalcula con el límite del servidor; al volver a
  // la pestaña (los temporizadores se frenan en segundo plano) se recalcula
  // enseguida.
  useEffect(() => {
    if (!enCurso || !controlador) return undefined;

    const tick = () => controlador.tick();
    const id = setInterval(tick, INTERVALO_TICK_MS);

    document.addEventListener('visibilitychange', tick);
    window.addEventListener('pageshow', tick);
    window.addEventListener('focus', tick);

    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('pageshow', tick);
      window.removeEventListener('focus', tick);
    };
  }, [enCurso, controlador]);

  // 401: la sesión ya no es válida.
  useEffect(() => {
    if (estado.requiereLogin) navigate(LOGIN_PATH, { replace: true });
  }, [estado.requiereLogin, navigate]);

  // El título recibe el foco al abrir; el resultado, al cerrarse; un error
  // de activación o de cierre, en su bloque.
  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  useEffect(() => {
    if (fase === FASE_SOS.FINALIZADA) outcomeRef.current?.focus();
    if (
      fase === FASE_SOS.ERROR_ACTIVACION ||
      fase === FASE_SOS.ERROR_FINALIZACION
    ) {
      errorRef.current?.focus();
    }
  }, [fase]);

  function salir(ruta) {
    descartarIntervencionSos(controlador);
    navigate(ruta, { replace: true });
  }

  // RF-32: retoma la sesión pausada y comprueba que sea la misma, en el
  // mismo nodo. Si no, se avisa antes de abrir la que entregó el backend.
  async function reanudarChat(decision) {
    if (reanudandoRef.current) return;

    reanudandoRef.current = true;
    setRetorno({ estado: ESTADO_RETORNO.REANUDANDO });

    try {
      const reanudacion = await reanudarSesionPausada(decision);

      // La conversación reutiliza esta respuesta (solo en memoria).
      recordarInicioSesion(reanudacion.modelo);

      if (reanudacion.exacta) {
        salir(reanudacion.destino);
        return;
      }

      setRetorno({
        estado: ESTADO_RETORNO.NO_EXACTO,
        destino: reanudacion.destino,
        mismaSesion: reanudacion.mismaSesion,
      });
    } catch (error) {
      if (error?.status === 401) {
        navigate(LOGIN_PATH, { replace: true });
        return;
      }

      setRetorno({
        estado: ESTADO_RETORNO.ERROR,
        error: errorInicioParaConversacion(error),
      });
    } finally {
      reanudandoRef.current = false;
    }
  }

  const decision = decidirRetornoSos({
    resultado: estado.resultado,
    intervencion: estado.intervencion,
    contexto: controlador?.contexto ?? null,
    otraIntervencionAbierta:
      fase === FASE_SOS.ERROR_ACTIVACION &&
      estado.error?.codigo === CODIGO_ERROR_SOS.INTERVENCION_EN_CURSO,
  });

  const hayPausada = decision.tipo === TIPO_RETORNO_SOS.ELEGIR_REANUDACION;
  // RF-43 v2.0: solo se ofrece retomar con el cierre confirmado por el
  // backend (FINALIZADA, también si ya estaba cerrada). Con el cierre en
  // curso o fallido la intervención puede seguir activa: no se llama a
  // /iniciar.
  const elegirReanudacion = hayPausada && fase === FASE_SOS.FINALIZADA;
  const reanudacionPendiente = hayPausada && !elegirReanudacion;

  // Sin sesión pausada, o tras una reanudación no exacta (la sesión ya se
  // retomó: se abre la que entregó el backend).
  function volver() {
    if (retorno.estado === ESTADO_RETORNO.REANUDANDO) return;
    if (retorno.estado === ESTADO_RETORNO.NO_EXACTO) {
      salir(retorno.destino);
      return;
    }

    salir(decision.ruta);
  }

  // RF-43 v2.0: «Retomar» usa RF-32 (POST /chat/sesiones/iniciar).
  function retomar() {
    if (!elegirReanudacion || retorno.estado === ESTADO_RETORNO.NO_EXACTO) {
      return;
    }

    void reanudarChat(decision);
  }

  // «Ahora no»: no llama a /iniciar ni toca la sesión, que sigue PAUSADA.
  function ahoraNo() {
    if (reanudandoRef.current) return;

    salir(decision.ruta);
  }

  // Tras F5 o una entrada directa no hay intervención en memoria: un
  // toque la inicia (sin contexto de origen).
  function empezar() {
    if (controlador) return;

    marcarToqueSos();
    setControlador(
      solicitarIntervencionSos({
        contexto: null,
        toque: RELOJ_NAVEGADOR.mono(),
      }),
    );
  }

  return {
    fase,
    restanteMs: estado.restanteMs,
    nodo: estado.nodo,
    claveFormulario: `${estado.nodo?.idNodo ?? 'sin-nodo'}-${estado.secuencia}`,
    enviando: estado.enviando,
    cargandoNodo: estado.cargandoNodo,
    errorNodo: estado.errorNodo,
    errorEnvio: estado.errorEnvio,
    errorEnvioEnLinea:
      estado.accionErrorEnvio === ACCION_ERROR_ENVIO_SOS.INLINE
        ? estado.errorEnvio
        : null,
    accionErrorEnvio: estado.accionErrorEnvio,
    error: estado.error,
    resultado: estado.resultado,
    estadoDesconocido: estado.estadoDesconocido,
    recursos: estado.intervencion?.recursos ?? [],
    retorno,
    elegirReanudacion,
    reanudacionPendiente,
    tituloRef,
    outcomeRef,
    errorRef,
    responder: (respuesta) => controlador?.responder(respuesta),
    reintentarEnvio: () => controlador?.reintentarEnvio(),
    reintentarNodo: () => controlador?.reintentarNodo(),
    reintentarActivacion: () => controlador?.reintentarActivacion(),
    cerrar: () => controlador?.cerrar(),
    reintentarFinalizacion: () => controlador?.reintentarFinalizacion(),
    volver,
    retomar,
    ahoraNo,
    empezar,
    irAlInicio: () => salir(STUDENT_HOME_PATH),
  };
}
