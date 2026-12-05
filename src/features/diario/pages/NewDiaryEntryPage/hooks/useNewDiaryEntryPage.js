import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { obtenerEstadosEmocionales } from '../../../api/catalogos/obtenerEstadosEmocionales.js';
import { obtenerConfiguracion } from '../../../api/configuracion/obtenerConfiguracion.js';
import { registrarEntrada } from '../../../api/entradas/registrarEntrada.js';
import {
  aceptaCambio,
  contarPalabras,
} from '../../../services/conteoPalabras.js';
import {
  ACCION_ERROR,
  validarEntrada,
  vistaDeError,
} from '../../../services/entradaDiario.js';
import { leerPrecarga } from '../../../services/sugerenciaDiario.js';
import { CODIGO_DIARIO } from '../../../types/diario.js';
import { crearEnvioUnico } from '../../../utils/envioUnico.js';

const LOGIN_PATH = '/login';
const HOME_PATH = '/app/estudiante';
const HISTORY_PATH = '/app/estudiante/diario';

// D6: el borrador (texto y selecciones) vive solo en este estado. Nada en
// localStorage, sessionStorage ni consola: es un dato de salud.
export function useNewDiaryEntryPage() {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  // D5: objeto estable con la marca síncrona (equivale al useRef del brief,
  // sin leer refs durante el render).
  const [guarda] = useState(crearEnvioUnico);
  // RF-49: palabras e id llegan por estado de ruta y se leen una sola vez.
  const [precarga] = useState(() => leerPrecarga(state));
  const [idSugerencia, setIdSugerencia] = useState(precarga.idSugerencia);

  // Para no navegar ni cambiar estado si el estudiante sale con el POST en vuelo.
  const montado = useRef(false);
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [carga, setCarga] = useState({ estado: 'cargando' });
  const [texto, setTexto] = useState(precarga.texto);
  const [pegadoRechazado, setPegadoRechazado] = useState(false);
  const [codigoEstado, setCodigoEstado] = useState(null);
  const [nivel, setNivel] = useState(null);
  const [noSeguro, setNoSeguro] = useState(false);
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(null);
  const [guardada, setGuardada] = useState(null);

  useEffect(() => {
    montado.current = true;

    return () => {
      montado.current = false;
    };
  }, []);

  // Dato de salud: no queda en history.state al recargar ni al volver atrás.
  useEffect(() => {
    if (state != null) navigate(pathname, { replace: true, state: null });
  }, [state, pathname, navigate]);

  useEffect(() => {
    let cancelado = false;

    Promise.all([obtenerConfiguracion(), obtenerEstadosEmocionales()])
      .then(([{ limitePalabras }, estados]) => {
        if (!cancelado) setCarga({ estado: 'listo', limitePalabras, estados });
      })
      .catch((error) => {
        if (cancelado) return;

        const vista = vistaDeError(error);

        if (vista.accion === ACCION_ERROR.LOGIN) {
          navigate(LOGIN_PATH, { replace: true });
          return;
        }

        setCarga({ estado: 'error', ...vista });
      });

    return () => {
      cancelado = true;
    };
  }, [intentoCarga, navigate]);

  // Al llegar desde la nube el foco quedaría en `body`: va al final del texto.
  useEffect(() => {
    if (carga.estado !== 'listo' || !precarga.texto) return;

    const campo = document.getElementById('diario-texto');

    campo?.focus();
    campo?.setSelectionRange(precarga.texto.length, precarga.texto.length);
  }, [carga.estado, precarga]);

  const limite = carga.limitePalabras ?? 0;
  const palabras = contarPalabras(texto);
  const errores = intentado
    ? validarEntrada({ texto, codigoEstado, nivel, noSeguro, limite })
    : {};

  function cambiarTexto(nuevo) {
    // RF-45: al llegar al límite no entran palabras nuevas; editar sí.
    const acepta = aceptaCambio(texto, nuevo, limite);

    setPegadoRechazado(!acepta);
    if (acepta) setTexto(nuevo);
  }

  function alternarNoSeguro(marcado) {
    setNoSeguro(marcado);
    if (marcado) setNivel(null);
  }

  async function enviar(evento) {
    evento?.preventDefault();

    const invalidos = validarEntrada({
      texto,
      codigoEstado,
      nivel,
      noSeguro,
      limite,
    });
    const primero = ['texto', 'estado', 'deseo'].find((k) => invalidos[k]);

    if (primero) {
      setIntentado(true);
      document.getElementById(`diario-${primero}`)?.focus();
      return;
    }

    // La guarda se marca antes del fetch: un segundo clic no pasa (D5).
    await guarda.intentar(async () => {
      setEnviando(true);
      setErrorEnvio(null);

      try {
        const registro = await registrarEntrada({
          texto,
          codigoEstado,
          nivel,
          noSeguro,
          idSugerencia,
        });

        if (!montado.current) return;

        setGuardada(registro);
        // La sugerencia es de un solo uso.
        setIdSugerencia(null);
      } catch (error) {
        if (!montado.current) return;

        const vista = vistaDeError(error, { enEnvio: true });

        if (vista.accion === ACCION_ERROR.LOGIN) {
          navigate(LOGIN_PATH, { replace: true });
        } else {
          // Un id que el backend ya no acepta dejaría la entrada sin poder
          // guardarse: el siguiente «Guardar» va sin vínculo.
          if (error.codigo === CODIGO_DIARIO.SUGERENCIA_INVALIDA) {
            setIdSugerencia(null);
          }
          setErrorEnvio(vista);
        }
      } finally {
        if (montado.current) setEnviando(false);
      }
    });
  }

  function escribirOtra() {
    setTexto('');
    setIdSugerencia(null);
    setCodigoEstado(null);
    setNivel(null);
    setNoSeguro(false);
    setIntentado(false);
    setPegadoRechazado(false);
    setGuardada(null);
  }

  return {
    carga,
    texto,
    palabras,
    limite,
    pegadoRechazado,
    codigoEstado,
    nivel,
    noSeguro,
    errores,
    enviando,
    errorEnvio,
    guardada,
    reintentarCarga: () => {
      setCarga({ estado: 'cargando' });
      setIntentoCarga((n) => n + 1);
    },
    cambiarTexto,
    seleccionarEstado: setCodigoEstado,
    seleccionarNivel: setNivel,
    alternarNoSeguro,
    enviar,
    escribirOtra,
    irAlHistorial: () => navigate(HISTORY_PATH),
    irAlInicio: () => navigate(HOME_PATH),
  };
}
