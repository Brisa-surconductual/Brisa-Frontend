import { ESTADO_FLUJO } from '../../../types/estadoFlujo.js';

export const initialGroupTreesState = Object.freeze({
  // Listado: todos los flujos grupales; los filtros van en la dirección.
  page: 1,
  reloadKey: 0,
  status: 'loading', // loading | ready | error
  flujos: Object.freeze([]),
  loadError: '',
  // Catálogo de estados para el filtro (enum del backend)
  estadoOptions: Object.values(ESTADO_FLUJO),
  // Unidades temporales de todos los cronogramas; null mientras cargan.
  unidades: null,
  unidadesError: '',
  unidadError: '',
  // Formulario de creación
  nombre: '',
  nombreError: '',
  creation: Object.freeze({ status: 'idle', message: '' }), // idle | saving | success | error
});

export function groupTreesReducer(state, action) {
  switch (action.type) {
    // Otro filtro: se vuelve a la primera página. Puede cambiar la unidad del
    // flujo nuevo, así que se limpian sus avisos.
    case 'FILTER':
      return {
        ...state,
        page: 1,
        unidadError: '',
        creation: initialGroupTreesState.creation,
      };

    case 'PAGE':
      return { ...state, page: action.page };

    case 'RELOAD':
      return { ...state, status: 'loading', reloadKey: state.reloadKey + 1 };

    case 'LOADED':
      return {
        ...state,
        status: 'ready',
        flujos: action.flujos,
        loadError: '',
      };

    case 'LOAD_ERROR':
      return { ...state, status: 'error', loadError: action.message };

    case 'CATALOG':
      return { ...state, estadoOptions: action.estados };

    case 'UNIDADES':
      return { ...state, unidades: action.unidades, unidadesError: '' };

    case 'UNIDADES_ERROR':
      return { ...state, unidades: [], unidadesError: action.message };

    case 'UNIDAD_ERROR':
      return { ...state, unidadError: action.message };

    case 'NAME_CHANGE':
      return {
        ...state,
        nombre: action.nombre,
        nombreError: '',
        creation: initialGroupTreesState.creation,
      };

    case 'NAME_ERROR':
      return { ...state, nombreError: action.message };

    case 'CREATE_START':
      return { ...state, creation: { status: 'saving', message: '' } };

    case 'CREATE_OK':
      return {
        ...state,
        nombre: '',
        nombreError: '',
        creation: { status: 'success', message: action.message },
        // El nuevo borrador es el primero de la lista.
        page: 1,
        status: 'loading',
        reloadKey: state.reloadKey + 1,
      };

    case 'CREATE_ERROR':
      return {
        ...state,
        creation: { status: 'error', message: action.message },
      };

    default:
      return state;
  }
}
