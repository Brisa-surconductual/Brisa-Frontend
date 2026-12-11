import { describe, expect, it } from 'vitest';

import {
  FILTROS_UNIDAD_VACIOS,
  cambiarFiltros,
  filtrarUnidades,
  filtrosDeUnidad,
  opcionesFiltros,
  paginarFlujos,
  resolverUnidades,
} from './filtrosUnidad.js';

const unidad = (id, idCronograma, orden, nombre, fechaInicio, fechaFin) => ({
  id,
  idCronograma,
  nombreCronograma: `Cronograma ${idCronograma.toUpperCase()}`,
  orden,
  nombre,
  fechaInicio,
  fechaFin,
});
const UNIDADES = [
  unidad('a1', 'a', 1, 'Semana 1', '2026-12-01', '2026-12-07'),
  unidad('a2', 'a', 2, 'Semana 2', '2026-12-08', '2026-12-14'),
  unidad('a10', 'a', 10, 'Cierre', '2026-12-15', '2026-12-21'),
  unidad('b1', 'b', 1, 'Semana 1', '2027-01-01', '2027-01-07'),
];
const con = (filtros) => ({ ...FILTROS_UNIDAD_VACIOS, ...filtros });
const ids = (filtros) =>
  filtrarUnidades(UNIDADES, con(filtros)).map((u) => u.id);
const valores = (opciones) => opciones.map((o) => o.value);

describe('filtrarUnidades', () => {
  it.each([
    [{}, ['a1', 'a2', 'a10', 'b1']],
    [{ cronograma: 'a' }, ['a1', 'a2', 'a10']],
    [{ numero: '1' }, ['a1', 'b1']],
    [{ nombre: 'Semana 1' }, ['a1', 'b1']],
    [{ cronograma: 'b', nombre: 'Semana 1' }, ['b1']],
    [{ cronograma: 'b', numero: '2' }, []],
  ])('%j → %j', (filtros, esperado) => {
    expect(ids(filtros)).toEqual(esperado);
  });

  it.each([
    ['2026-12-05', '2026-12-09', ['a1', 'a2']],
    ['2026-12-07', '2026-12-07', ['a1']],
    ['2026-12-08', '2026-12-08', ['a2']],
    ['2026-11-01', '2027-12-31', ['a1', 'a2', 'a10', 'b1']],
    ['2026-12-25', '2026-12-28', []],
  ])('del %s al %s: unidades con algún día en el rango', (desde, hasta, r) => {
    expect(ids({ desde, hasta })).toEqual(r);
  });
});

describe('opcionesFiltros', () => {
  it('sin filtros: sin repetir y el 10 después del 2', () => {
    const opciones = opcionesFiltros(UNIDADES, con({}));

    expect(valores(opciones.cronograma)).toEqual(['a', 'b']);
    expect(valores(opciones.numero)).toEqual(['1', '2', '10']);
    expect(valores(opciones.nombre)).toEqual([
      'Cierre',
      'Semana 1',
      'Semana 2',
    ]);
    expect(opciones.periodos).toHaveLength(4);
  });

  it('el cronograma limita las unidades, no los cronogramas', () => {
    const opciones = opcionesFiltros(UNIDADES, con({ cronograma: 'b' }));

    expect(valores(opciones.cronograma)).toEqual(['a', 'b']);
    expect(valores(opciones.numero)).toEqual(['1']);
    expect(valores(opciones.nombre)).toEqual(['Semana 1']);
    expect(opciones.periodos).toEqual([
      { desde: '2027-01-01', hasta: '2027-01-07' },
    ]);
  });

  it('con una unidad elegida se siguen viendo todas las del cronograma', () => {
    const opciones = opcionesFiltros(
      UNIDADES,
      con({
        cronograma: 'a',
        numero: '1',
        nombre: 'Semana 1',
        desde: '2026-12-01',
        hasta: '2026-12-02',
      }),
    );

    expect(valores(opciones.numero)).toEqual(['1', '2', '10']);
    expect(valores(opciones.nombre)).toHaveLength(3);
  });
});

describe('cambiarFiltros', () => {
  const cambiar = (filtros, cambios) =>
    cambiarFiltros(UNIDADES, con(filtros), cambios);

  it('otro número quita el nombre de la unidad anterior, y al revés', () => {
    const elegida = { cronograma: 'a', numero: '1', nombre: 'Semana 1' };

    expect(cambiar(elegida, { numero: '2' })).toEqual(
      con({ cronograma: 'a', numero: '2' }),
    );
    expect(cambiar(elegida, { nombre: 'Cierre' })).toEqual(
      con({ cronograma: 'a', nombre: 'Cierre' }),
    );
  });

  it('otro cronograma quita solo lo que no existe en él', () => {
    expect(
      cambiar({ cronograma: 'a', numero: '2' }, { cronograma: 'b' }),
    ).toEqual(con({ cronograma: 'b' }));
    expect(
      cambiar({ cronograma: 'a', numero: '1' }, { cronograma: 'b' }),
    ).toEqual(con({ cronograma: 'b', numero: '1' }));
  });

  it('las fechas y quitar un filtro no tocan los demás', () => {
    const elegida = { cronograma: 'a', numero: '1', nombre: 'Semana 1' };
    const fechas = { desde: '2030-01-01', hasta: '2030-01-02' };

    expect(cambiar(elegida, fechas)).toEqual(con({ ...elegida, ...fechas }));
    expect(cambiar(elegida, { nombre: '' })).toEqual(
      con({ ...elegida, nombre: '' }),
    );
  });
});

describe('resolverUnidades', () => {
  it('sin filtros no limita; con filtros da las unidades', () => {
    const base = { unidades: UNIDADES, idDirecto: '' };

    expect(resolverUnidades({ ...base, filtros: con({}) }).ids).toBeNull();
    expect(
      resolverUnidades({ ...base, filtros: con({ numero: '1' }) }).ids,
    ).toEqual(['a1', 'b1']);
  });

  it('el enlace a una unidad llega con sus filtros puestos', () => {
    expect(
      resolverUnidades({
        unidades: UNIDADES,
        idDirecto: 'b1',
        filtros: con({}),
      }),
    ).toEqual({ filtros: filtrosDeUnidad(UNIDADES[3]), ids: ['b1'] });
    expect(filtrosDeUnidad(UNIDADES[3])).toEqual(
      con({ cronograma: 'b', numero: '1', nombre: 'Semana 1' }),
    );
  });

  it('si fallaron las unidades, el enlace sigue sirviendo', () => {
    const base = { unidades: [], filtros: con({ numero: '1' }) };

    expect(resolverUnidades({ ...base, idDirecto: 'x' }).ids).toEqual(['x']);
    expect(resolverUnidades({ ...base, idDirecto: '' }).ids).toBeNull();
  });
});

describe('paginarFlujos', () => {
  const FLUJOS = [
    { id: 1, estado: 'BORRADOR', idUnidadTemporal: 'a1' },
    { id: 2, estado: 'PUBLICADO', idUnidadTemporal: 'a1' },
    { id: 3, estado: 'PUBLICADO', idUnidadTemporal: null },
  ];
  const pagina = (opciones) =>
    paginarFlujos(FLUJOS, {
      ids: null,
      estado: '',
      page: 1,
      pageSize: 2,
      ...opciones,
    });

  it('solo sin filtro de unidad incluye los flujos sin unidad', () => {
    expect(pagina({})).toMatchObject({ total: 3, totalPages: 2 });
    expect(pagina({ ids: ['a1'], estado: 'PUBLICADO' }).items).toEqual([
      FLUJOS[1],
    ]);
    expect(pagina({ ids: [] })).toMatchObject({ total: 0, totalPages: 1 });
  });

  it('una página que ya no existe pasa a la última', () => {
    expect(pagina({ page: 9 })).toMatchObject({ page: 2, items: [FLUJOS[2]] });
  });
});
