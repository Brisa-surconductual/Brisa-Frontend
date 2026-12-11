import { useEffect, useReducer } from 'react';
import { useSearchParams } from 'react-router-dom';

import { crearFlujoGrupal } from '../../../api/arbol/crearFlujoGrupal.js';
import { listarTodosLosFlujos } from '../../../api/arbol/listarTodosLosFlujos.js';
import { obtenerCatalogos } from '../../../api/arbol/obtenerCatalogos.js';
import { listarUnidades } from '../../../api/unidad/listarUnidades.js';
import { useBorradorDeUnidad } from '../../../hooks/useBorradorDeUnidad.js';
import {
  FILTROS_UNIDAD_VACIOS,
  cambiarFiltros,
  hayFiltrosUnidad,
  opcionesFiltros,
  paginarFlujos,
  resolverUnidades,
} from '../../../services/filtrosUnidad.js';
import {
  describirErrorAdmin,
  esBorradorExistente,
  mapFlujo,
  validarNombreFlujo,
} from '../../../services/flujosAdmin.js';
import { mapUnidades } from '../../../services/unidadesAdmin.js';
import { MODALIDAD } from '../../../types/estadosChat.js';
import { esFecha } from '../../../utils/calendario.js';
import {
  groupTreesReducer,
  initialGroupTreesState,
} from '../utils/groupTreesState.js';

const PAGE_SIZE = 10;
// Los filtros van en la dirección: se conservan al recargar o al volver.
// `unidad` es el enlace directo desde el cronograma y el detalle del flujo.
const PARAM_UNIDAD = 'unidad';
const PARAM_ESTADO = 'estado';
const CAMPOS_FECHA = new Set(['desde', 'hasta']);

// Solo los que tienen valor, para no dejar filtros vacíos en la dirección.
const soloConValor = (valores) =>
  Object.fromEntries(Object.entries(valores).filter(([, valor]) => valor));

export function useGroupTreesPage() {
  const [state, dispatch] = useReducer(
    groupTreesReducer,
    initialGroupTreesState,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const { unidades, flujos, page, reloadKey } = state;

  const idDirecto = searchParams.get(PARAM_UNIDAD) ?? '';
  const estado = searchParams.get(PARAM_ESTADO) ?? '';
  const filtrosDireccion = Object.fromEntries(
    Object.keys(FILTROS_UNIDAD_VACIOS).map((campo) => {
      const valor = searchParams.get(campo) ?? '';
      return [campo, CAMPOS_FECHA.has(campo) && !esFecha(valor) ? '' : valor];
    }),
  );
  const { filtros, ids } = resolverUnidades({
    unidades,
    idDirecto,
    filtros: filtrosDireccion,
  });
  // El flujo nuevo va en la única unidad que dejan los filtros.
  const idUnidad = ids?.length === 1 ? ids[0] : '';

  // Con filtros en la dirección, la lista espera a conocer las unidades.
  const esperaUnidades =
    unidades === null && !idDirecto && hayFiltrosUnidad(filtrosDireccion);
  const status =
    state.status === 'ready' && esperaUnidades ? 'loading' : state.status;

  const { borrador, recargar: recargarBorrador } =
    useBorradorDeUnidad(idUnidad);

  useEffect(() => {
    let cancelado = false;

    listarTodosLosFlujos({ modalidad: MODALIDAD.GRUPAL })
      .then((filas) => {
        if (!cancelado) {
          dispatch({ type: 'LOADED', flujos: filas.map(mapFlujo) });
        }
      })
      .catch((error) => {
        if (!cancelado) {
          dispatch({ type: 'LOAD_ERROR', message: describirErrorAdmin(error) });
        }
      });

    return () => {
      cancelado = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelado = false;

    listarUnidades()
      .then((filas) => {
        if (!cancelado) {
          dispatch({ type: 'UNIDADES', unidades: mapUnidades(filas) });
        }
      })
      .catch((error) => {
        if (!cancelado) {
          dispatch({
            type: 'UNIDADES_ERROR',
            message: describirErrorAdmin(error),
          });
        }
      });

    return () => {
      cancelado = true;
    };
  }, []);

  // Los estados del filtro salen del catálogo del backend. Si falla, se
  // conservan los del enum local: no bloquea la pantalla.
  useEffect(() => {
    let cancelado = false;

    obtenerCatalogos()
      .then((catalogos) => {
        const estados = catalogos.enums.estado_flujo;

        if (!cancelado && Array.isArray(estados) && estados.length > 0) {
          dispatch({ type: 'CATALOG', estados });
        }
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, []);

  const aplicar = (valores) => {
    dispatch({ type: 'FILTER' });
    setSearchParams(soloConValor(valores), { replace: true });
  };

  function changeEstado(valor) {
    // Conserva el enlace directo a la unidad, si se llegó por él.
    aplicar({
      ...(idDirecto ? { [PARAM_UNIDAD]: idDirecto } : filtros),
      estado: valor,
    });
  }

  function changeFiltros(cambios) {
    aplicar({ ...cambiarFiltros(unidades ?? [], filtros, cambios), estado });
  }

  async function createFlow() {
    // Un flujo sin unidad no se puede publicar.
    if (!idUnidad) {
      dispatch({
        type: 'UNIDAD_ERROR',
        message: 'Usa los filtros hasta dejar una sola unidad temporal.',
      });
      return;
    }

    // Ya hay un borrador en la unidad: el formulario está deshabilitado.
    if (borrador) return;

    const mensajeNombre = validarNombreFlujo(state.nombre);

    if (mensajeNombre) {
      dispatch({ type: 'NAME_ERROR', message: mensajeNombre });
      return;
    }

    dispatch({ type: 'CREATE_START' });

    try {
      const creado = mapFlujo(
        await crearFlujoGrupal({
          nombre: state.nombre.trim(),
          idUnidadTemporal: idUnidad,
        }),
      );

      dispatch({
        type: 'CREATE_OK',
        message: `Flujo «${creado.nombre}» creado como borrador (versión ${creado.version}).`,
      });
      // El filtro de estado podría ocultar el borrador recién creado.
      if (estado) {
        setSearchParams(
          (actuales) => {
            const sinEstado = new URLSearchParams(actuales);
            sinEstado.delete(PARAM_ESTADO);
            return sinEstado;
          },
          { replace: true },
        );
      }
      recargarBorrador();
    } catch (error) {
      dispatch({ type: 'CREATE_ERROR', message: describirErrorAdmin(error) });
      // Otra persona creó el borrador mientras tanto: se consulta cuál es.
      if (esBorradorExistente(error)) recargarBorrador();
    }
  }

  return {
    ...state,
    status,
    listado: paginarFlujos(flujos, { ids, estado, page, pageSize: PAGE_SIZE }),
    filtros,
    opciones: opcionesFiltros(unidades ?? [], filtros),
    estado,
    sinUnidades: ids?.length === 0,
    hayFiltros:
      Boolean(idDirecto || estado) || hayFiltrosUnidad(filtrosDireccion),
    idUnidad,
    borrador,
    changeEstado,
    changeFiltros,
    clearFiltros: () => aplicar({}),
    changeNombre: (nombre) => dispatch({ type: 'NAME_CHANGE', nombre }),
    createFlow,
    changePage: (nueva) => dispatch({ type: 'PAGE', page: nueva }),
    retry: () => dispatch({ type: 'RELOAD' }),
  };
}
