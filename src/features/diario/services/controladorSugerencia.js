// RF-49: momentos de evaluación y respuesta de la nube. Vive fuera de React
// (como el controlador del SOS) para probar las carreras sin DOM. Todo queda
// en memoria: es un dato de salud y muere con la sesión de la app.
import { ORIGEN_EVALUACION, RUTA_NUEVA_ENTRADA } from '../types/diario.js';

import {
  debeEvaluar,
  esRutaCronograma,
  esRutaSos,
  rutaPermiteNube,
} from './sugerenciaDiario.js';

export function crearControladorSugerencia({
  evaluar,
  responder,
  ahora = Date.now,
}) {
  let estado = { sugerencia: null, ocupada: false, ruta: '', pausada: false };
  // Ni las respondidas ni las apartadas por el SOS se vuelven a mostrar.
  const descartadas = new Set();
  const oyentes = new Set();
  let ultima = null;
  let enCurso = false;
  let siguiente = null;
  let volvio = false;
  let activo = true;
  let alVencer = null;

  function fijar(cambios) {
    estado = { ...estado, ...cambios };
    oyentes.forEach((avisar) => avisar());
  }

  const visible = () =>
    Boolean(estado.sugerencia) &&
    !estado.pausada &&
    rutaPermiteNube(estado.ruta);

  function apartar() {
    descartadas.add(estado.sugerencia.idSugerencia);
    fijar({ sugerencia: null });
  }

  function recibir(sugerencia) {
    if (!sugerencia || estado.ocupada) return;
    if (descartadas.has(sugerencia.idSugerencia)) return;
    if (sugerencia.idSugerencia === estado.sugerencia?.idSugerencia) return;

    // Llegó con el SOS abierto: no se muestra en esta sesión.
    if (esRutaSos(estado.ruta)) descartadas.add(sugerencia.idSugerencia);
    else fijar({ sugerencia });
  }

  // Sin mensaje (HU 9 y 11), salvo la sesión vencida: la cierra la app.
  function revisarSesion(error) {
    if (error?.status === 401 && activo) alVencer?.();
  }

  async function pedir(origen) {
    if (!debeEvaluar(origen, ahora(), ultima)) return;

    if (enCurso) {
      siguiente = origen;
      return;
    }

    enCurso = true;
    ultima = ahora();

    try {
      recibir(await evaluar(origen));
    } catch (error) {
      revisarSesion(error);
    }

    enCurso = false;
    const pendiente = siguiente;
    siguiente = null;
    if (pendiente && activo && !estado.pausada) await pedir(pendiente);
  }

  function ignorar() {
    const { sugerencia, ocupada } = estado;
    if (!sugerencia || ocupada) return;

    apartar();
    // Si falla se cierra igual: puede reaparecer al recargar.
    responder(sugerencia.idSugerencia).catch(revisarSesion);
  }

  return {
    getEstado: () => estado,
    suscribir(avisar) {
      oyentes.add(avisar);
      return () => oyentes.delete(avisar);
    },
    activar() {
      activo = true;
      return () => {
        activo = false;
      };
    },
    alVencerSesion(avisar) {
      alVencer = avisar;
    },
    // La primera pantalla evalúa el origen de la sesión; repetir la misma
    // ruta (doble montaje en desarrollo) no hace nada.
    entrarEnRuta(ruta, origenInicial) {
      const anterior = estado.ruta;
      if (ruta === anterior) return Promise.resolve();

      if (anterior === '') {
        fijar({ ruta });
        if (estado.sugerencia && esRutaSos(ruta)) apartar();
        return pedir(origenInicial);
      }

      if (esRutaSos(ruta)) {
        if (estado.sugerencia && !estado.ocupada) apartar();
      } else if (visible()) {
        ignorar();
      }

      fijar({ ruta });

      return esRutaCronograma(ruta)
        ? pedir(ORIGEN_EVALUACION.CRONOGRAMA)
        : Promise.resolve();
    },
    pausar(pausada) {
      if (pausada !== estado.pausada) fijar({ pausada });
    },
    alCompletarChat: () => pedir(ORIGEN_EVALUACION.CHAT),
    alVolver() {
      volvio = true;
    },
    // A-108: cada evaluación renueva la sesión en el servidor, así que el
    // regreso a primer plano espera la primera interacción del estudiante.
    alInteractuar() {
      if (!volvio || estado.pausada) return Promise.resolve();

      volvio = false;
      return pedir(ORIGEN_EVALUACION.REAPERTURA);
    },
    ignorar,
    async aceptar(palabras, navegar) {
      const { sugerencia, ocupada, ruta } = estado;
      if (!sugerencia || ocupada) return;
      if (palabras.length < 1 || palabras.length > sugerencia.maxSeleccion) {
        return;
      }

      const { idSugerencia } = sugerencia;
      descartadas.add(idSugerencia);
      fijar({ ocupada: true });

      let vinculada = true;
      try {
        await responder(idSugerencia, palabras);
      } catch (error) {
        vinculada = false;
        // Con la sesión vencida no se navega: manda el cierre de sesión.
        if (error?.status === 401) {
          fijar({ ocupada: false, sugerencia: null });
          revisarSesion(error);
          return;
        }
      }

      fijar({ ocupada: false, sugerencia: null });

      // Si el estudiante ya cambió de pantalla (o salió), no se le arrastra.
      if (!activo || estado.ruta !== ruta) return;

      navegar(RUTA_NUEVA_ENTRADA, {
        state: {
          palabrasSugeridas: palabras,
          // Sin aceptación confirmada, enviar el id haría fallar el guardado.
          ...(vinculada && { idSugerencia }),
        },
      });
    },
    esVisible: visible,
  };
}
