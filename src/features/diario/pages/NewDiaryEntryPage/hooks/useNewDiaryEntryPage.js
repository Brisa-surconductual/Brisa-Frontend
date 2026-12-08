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
import { textoPrecargado } from '../../../services/sugerenciaDiario.js';
import { CODIGO_DIARIO } from '../../../types/diario.js';
import { crearEnvioUnico } from '../../../utils/envioUnico.js';

const LOGIN_PATH = '/login';
const HOME_PATH = '/app/estudiante';

// RF-49: un vínculo que ya no vale (p. ej. usado en otra pestaña) no debe
// impedir guardar. El rechazo no deja nada escrito: se repite sin él.
async function registrar(entrada) {
  try {
    return await registrarEntrada(entrada);
  } catch (error) {
    if (
      !entrada.idSugerencia ||
      error.codigo !== CODIGO_DIARIO.SUGERENCIA_INVALIDA
    ) {
      throw error;
    }

    return registrarEntrada({ ...entrada, idSugerencia: null });
  }
}

// D6: el borrador (texto y selecciones) vive solo en este estado. Nada en
// localStorage, sessionStorage ni consola: es un dato de salud.
export function useNewDiaryEntryPage() {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  // D5: objeto estable con la marca síncrona (equivale al useRef del brief,
  // sin leer refs durante el render).
  const [guarda] = useState(crearEnvioUnico);
  // RF-49: la nube envía la sugerencia y sus palabras por estado de ruta.
  const [idSugerencia, setIdSugerencia] = useState(
    state?.idSugerencia ?? null,
  );

  // Para no navegar ni cambiar estado si el estudiante sale con el POST en vuelo.
  const montado = useRef(false);
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [carga, setCarga] = useState({ estado: 'cargando' });
  const [texto, setTexto] = useState(() =>
    textoPrecargado(state?.palabrasSugeridas),
  );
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

  // RF-155: se publicó otra versión del catálogo con el formulario abierto.
  // Si la recarga falla, queda el rechazo del envío, que ya se muestra.
  async function recargarEstados() {
    const estados = await obtenerEstadosEmocionales().catch(() => null);

    if (!estados || !montado.current) return;

    setCarga({ ...carga, estados });
    if (!estados.some(({ codigo }) => codigo === codigoEstado)) {
      setCodigoEstado(null);
    }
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
        const registro = await registrar({
          texto,
          codigoEstado,
          nivel,
          noSeguro,
          idSugerencia,
        });

        if (!montado.current) return;

        setGuardada(registro);
        // La sugerencia es de un solo uso: ni en otra entrada ni al recargar.
        setIdSugerencia(null);
        navigate(pathname, { replace: true, state: null });
      } catch (error) {
        if (!montado.current) return;

        const vista = vistaDeError(error, { enEnvio: true });

        if (vista.accion === ACCION_ERROR.LOGIN) {
          navigate(LOGIN_PATH, { replace: true });
        } else {
          if (error.codigo === CODIGO_DIARIO.ESTADO_INVALIDO) {
            await recargarEstados();
          }
          if (montado.current) setErrorEnvio(vista);
        }
      } finally {
        if (montado.current) setEnviando(false);
      }
    });
  }

  function escribirOtra() {
    setTexto('');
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
    irAlInicio: () => navigate(HOME_PATH),
  };
}
