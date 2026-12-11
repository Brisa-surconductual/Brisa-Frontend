import { useEffect, useReducer } from 'react';
import { useSearchParams } from 'react-router-dom';

import { crearFlujoGrupal } from '../../../api/arbol/crearFlujoGrupal.js';
import { listarFlujos } from '../../../api/arbol/listarFlujos.js';
import { obtenerCatalogos } from '../../../api/arbol/obtenerCatalogos.js';
import { listarUnidades } from '../../../api/unidad/listarUnidades.js';
import { useBorradorDeUnidad } from '../../../hooks/useBorradorDeUnidad.js';
import {
  describirErrorAdmin,
  esBorradorExistente,
  mapFlujo,
  mapListadoFlujos,
  validarNombreFlujo,
} from '../../../services/flujosAdmin.js';
import { mapUnidades } from '../../../services/unidadesAdmin.js';
import { MODALIDAD } from '../../../types/estadosChat.js';
import {
  groupTreesReducer,
  initialGroupTreesState,
} from '../utils/groupTreesState.js';

const PAGE_SIZE = 10;
// La unidad elegida va en la dirección: así se llega desde el cronograma.
const PARAM_UNIDAD = 'unidad';

async function cargarListado(
  dispatch,
  { estado, idUnidad, page },
  estaCancelado,
) {
  try {
    const respuesta = await listarFlujos({
      modalidad: MODALIDAD.GRUPAL,
      estado,
      idUnidadTemporal: idUnidad,
      page,
      pageSize: PAGE_SIZE,
    });

    if (!estaCancelado()) {
      dispatch({ type: 'LOADED', listado: mapListadoFlujos(respuesta) });
    }
  } catch (error) {
    if (!estaCancelado()) {
      dispatch({ type: 'LOAD_ERROR', message: describirErrorAdmin(error) });
    }
  }
}

export function useGroupTreesPage() {
  const [state, dispatch] = useReducer(
    groupTreesReducer,
    initialGroupTreesState,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const idUnidad = searchParams.get(PARAM_UNIDAD) ?? '';
  const { estado, page, reloadKey } = state;
  const { borrador, recargar: recargarBorrador } =
    useBorradorDeUnidad(idUnidad);

  useEffect(() => {
    let cancelado = false;

    void cargarListado(dispatch, { estado, idUnidad, page }, () => cancelado);

    return () => {
      cancelado = true;
    };
  }, [estado, idUnidad, page, reloadKey]);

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

  async function createFlow() {
    // Un flujo sin unidad no se puede publicar.
    if (!idUnidad) {
      dispatch({
        type: 'UNIDAD_ERROR',
        message: 'Elige la unidad temporal del flujo.',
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
      recargarBorrador();
    } catch (error) {
      dispatch({ type: 'CREATE_ERROR', message: describirErrorAdmin(error) });
      // Otra persona creó el borrador mientras tanto: se consulta cuál es.
      if (esBorradorExistente(error)) recargarBorrador();
    }
  }

  return {
    ...state,
    idUnidad,
    borrador,
    changeUnidad: (id) => {
      dispatch({ type: 'UNIDAD_CHANGE' });
      setSearchParams(id ? { [PARAM_UNIDAD]: id } : {}, { replace: true });
    },
    changeNombre: (nombre) => dispatch({ type: 'NAME_CHANGE', nombre }),
    createFlow,
    changeEstado: (valor) =>
      dispatch({ type: 'FILTER', estado: valor, page: 1 }),
    changePage: (nueva) => dispatch({ type: 'FILTER', estado, page: nueva }),
    retry: () => dispatch({ type: 'RELOAD' }),
  };
}
