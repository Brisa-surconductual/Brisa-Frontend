import { describe, expect, it } from 'vitest';

import {
  groupTreesReducer,
  initialGroupTreesState,
} from './groupTreesState.js';

const reduce = (state, action) => groupTreesReducer(state, action);

describe('groupTreesReducer', () => {
  it('arranca cargando y en la primera página', () => {
    expect(initialGroupTreesState.status).toBe('loading');
    expect(initialGroupTreesState.page).toBe(1);
  });

  it('filtrar vuelve a la primera página, sin recargar y sin avisos', () => {
    const enPagina2 = reduce(
      {
        ...initialGroupTreesState,
        status: 'ready',
        unidadError: 'x',
        creation: { status: 'success', message: 'y' },
      },
      { type: 'PAGE', page: 2 },
    );
    expect(enPagina2.page).toBe(2);

    expect(reduce(enPagina2, { type: 'FILTER' })).toMatchObject({
      page: 1,
      status: 'ready',
      unidadError: '',
      creation: { status: 'idle' },
    });
  });

  it('carga y error del listado', () => {
    const ok = reduce(initialGroupTreesState, {
      type: 'LOADED',
      flujos: [],
    });
    expect(ok.status).toBe('ready');

    const fail = reduce(ok, { type: 'LOAD_ERROR', message: 'Falló.' });
    expect(fail).toMatchObject({ status: 'error', loadError: 'Falló.' });
  });

  it('escribir el nombre limpia el error y el aviso anterior', () => {
    const conError = {
      ...initialGroupTreesState,
      nombreError: 'x',
      creation: { status: 'error', message: 'y' },
    };
    const next = reduce(conError, { type: 'NAME_CHANGE', nombre: 'Flujo' });

    expect(next.nombre).toBe('Flujo');
    expect(next.nombreError).toBe('');
    expect(next.creation.status).toBe('idle');
  });

  it('crear con éxito limpia el formulario y recarga el listado completo', () => {
    const next = reduce(
      {
        ...initialGroupTreesState,
        nombre: 'Flujo',
        page: 3,
      },
      { type: 'CREATE_OK', message: 'Creado.' },
    );

    expect(next).toMatchObject({
      nombre: '',
      page: 1,
      status: 'loading',
      reloadKey: 1,
    });
    expect(next.creation).toEqual({ status: 'success', message: 'Creado.' });
  });

  it('un error al crear conserva el nombre escrito', () => {
    const next = reduce(
      { ...initialGroupTreesState, nombre: 'Flujo' },
      { type: 'CREATE_ERROR', message: 'No se pudo.' },
    );

    expect(next.nombre).toBe('Flujo');
    expect(next.creation).toEqual({ status: 'error', message: 'No se pudo.' });
  });
});
