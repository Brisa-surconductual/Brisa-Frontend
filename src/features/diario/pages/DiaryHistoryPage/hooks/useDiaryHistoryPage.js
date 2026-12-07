import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { listarHistorial } from '../../../api/historial/listarHistorial.js';
import { ACCION_ERROR } from '../../../services/entradaDiario.js';
import {
  contarFiltros,
  estadoDeLista,
  fechasCompletas,
  FILTROS_VACIOS,
  hayFiltros,
  mismosFiltros,
  paginacion,
  rangoInvalido,
  vistaDeErrorHistorial,
} from '../../../services/historialDiario.js';

const LOGIN_PATH = '/login';

// RF-47. No depende de `/diario/configuracion`: el titular sin consentimiento
// también lee su historial (RF-52). Texto y filtros viven solo en memoria.
export function useDiaryHistoryPage() {
  const navigate = useNavigate();
  // `borrador` es lo que muestran los campos; `filtros`, lo que se consulta.
  const [borrador, setBorrador] = useState(FILTROS_VACIOS);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [offset, setOffset] = useState(0);
  const [intento, setIntento] = useState(0);
  const [consulta, setConsulta] = useState({ estado: 'cargando' });

  useEffect(() => {
    // Una respuesta que llega después de cambiar la consulta se ignora.
    let cancelado = false;

    listarHistorial({ ...filtros, offset })
      .then((datos) => {
        if (cancelado) return;

        setConsulta({
          estado: 'listo',
          items: datos.items,
          total: datos.total,
          lista: estadoDeLista(datos, hayFiltros(filtros)),
          pagina: paginacion(datos),
        });
      })
      .catch((error) => {
        if (cancelado) return;

        const vista = vistaDeErrorHistorial(error);

        if (vista.accion === ACCION_ERROR.LOGIN) {
          navigate(LOGIN_PATH, { replace: true });
          return;
        }

        // Sin datos de la consulta anterior (RF-47: sin datos parciales).
        setConsulta({ estado: 'error', error: vista.error });
      });

    return () => {
      cancelado = true;
    };
  }, [filtros, offset, intento, navigate]);

  // Mientras carga se conserva la paginación, deshabilitada.
  const cargar = () =>
    setConsulta(({ pagina }) => ({ estado: 'cargando', pagina }));

  // Cambiar un filtro vuelve a la página 1. Las fechas solo se aplican
  // completas y con un rango válido; mientras una está a medias, los demás
  // filtros se consultan con las fechas ya aplicadas.
  function aplicar(siguiente) {
    setBorrador(siguiente);

    const { fechaInicio, fechaFin } = filtros;
    const efectivos = fechasCompletas(siguiente)
      ? siguiente
      : { ...siguiente, fechaInicio, fechaFin };

    if (rangoInvalido(efectivos) || mismosFiltros(efectivos, filtros)) return;

    cargar();
    setFiltros(efectivos);
    setOffset(0);
  }

  return {
    borrador,
    consulta,
    rangoInvalido: rangoInvalido(borrador),
    filtrosActivos: contarFiltros(borrador),
    cambiarFiltro: (campo, valor) => aplicar({ ...borrador, [campo]: valor }),
    limpiarFiltros: () => aplicar(FILTROS_VACIOS),
    irAPagina: (numero) => {
      cargar();
      setOffset((numero - 1) * consulta.pagina.limit);
    },
    reintentar: () => {
      cargar();
      setIntento((n) => n + 1);
    },
  };
}
