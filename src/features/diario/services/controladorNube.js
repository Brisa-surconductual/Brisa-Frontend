// RF-49: estado de la nube, fuera de React para probar las carreras sin DOM.
// Todo vive en memoria (dato de salud) y muere con el layout del estudiante.
import { ORIGEN_EVALUACION } from '../types/diario.js';

import { esConversacion } from './sugerenciaDiario.js';

const VACIO = Object.freeze({ sugerencia: null, ocupada: false, error: null });

// Ya respondida, expirada o inexistente: no se puede vincular.
const NO_VINCULABLE = Object.freeze([404, 409]);

export function crearControladorNube({ evaluar, responder }) {
  const oyentes = new Set();
  const ignoradas = new Set();
  const aceptadas = new Set();
  let estado = VACIO;
  let ruta = null;
  let turno = 0;

  function fijar(cambios) {
    estado = { ...estado, ...cambios };
    oyentes.forEach((avisar) => avisar());
  }

  // Si falla, se reintenta cuando el backend la vuelva a proponer.
  function enviarIgnorada(idSugerencia) {
    responder(idSugerencia).catch(() => {});
  }

  function porMostrar(sugerencia) {
    const id = sugerencia?.idSugerencia;

    if (ignoradas.has(id)) enviarIgnorada(id);

    return ignoradas.has(id) || aceptadas.has(id) ? null : sugerencia;
  }

  // Sin mensajes: un fallo aquí no afecta la pantalla en la que se está.
  async function revisar(origen) {
    const propio = ++turno;
    let recibida;

    try {
      recibida = await evaluar(origen);
    } catch {
      return;
    }

    // Solo vale la última consulta, y nunca a mitad de una aceptación.
    if (propio !== turno || estado.ocupada) return;

    const sugerencia = porMostrar(recibida);

    // La misma nube no se reemplaza: se perdería lo que iba seleccionado.
    if (sugerencia?.idSugerencia !== estado.sugerencia?.idSugerencia) {
      fijar({ sugerencia, error: null });
    }
  }

  return {
    getEstado: () => estado,
    suscribir(avisar) {
      oyentes.add(avisar);

      return () => oyentes.delete(avisar);
    },

    // Al abrir la app (o iniciar sesión) y al salir de una conversación. No
    // hace falta saber si se completó: lo decide el backend.
    entrarEnRuta(nueva) {
      const anterior = ruta;

      ruta = nueva;
      if (anterior === null) return revisar(ORIGEN_EVALUACION.REAPERTURA);
      if (esConversacion(anterior) && !esConversacion(nueva)) {
        return revisar(ORIGEN_EVALUACION.CHAT);
      }

      return Promise.resolve();
    },
    salir() {
      ruta = null;
      turno += 1;
    },
    alVolver: () => revisar(ORIGEN_EVALUACION.REAPERTURA),

    ignorar() {
      const { sugerencia, ocupada } = estado;
      if (!sugerencia || ocupada) return;

      ignoradas.add(sugerencia.idSugerencia);
      fijar(VACIO);
      enviarIgnorada(sugerencia.idSugerencia);
    },

    // Devuelve con qué abrir «Nueva entrada», o `null` si no hay que abrirla.
    async aceptar(palabras) {
      const { sugerencia, ocupada } = estado;
      if (!sugerencia || ocupada || palabras.length === 0) return null;

      const { idSugerencia } = sugerencia;
      const rutaInicial = ruta;
      let vinculada = true;

      fijar({ ocupada: true, error: null });

      try {
        await responder(idSugerencia, palabras);
      } catch (error) {
        if (!NO_VINCULABLE.includes(error.status)) {
          fijar({ ocupada: false, error });
          return null;
        }
        vinculada = false;
      }

      aceptadas.add(idSugerencia);
      fijar(VACIO);

      // Si entretanto cambió de pantalla o salió, no se le arrastra.
      if (ruta !== rutaInicial) return null;

      return {
        palabrasSugeridas: palabras,
        idSugerencia: vinculada ? idSugerencia : null,
      };
    },
  };
}
