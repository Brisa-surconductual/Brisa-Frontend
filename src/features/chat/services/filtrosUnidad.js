// Búsqueda de unidades temporales por sus datos. Un filtro vacío no limita.
export const FILTROS_UNIDAD_VACIOS = Object.freeze({
  cronograma: '', // id: dos cronogramas pueden llamarse igual
  numero: '',
  nombre: '',
  // Rango de días AAAA-MM-DD
  desde: '',
  hasta: '',
});

const CUMPLE = Object.freeze({
  cronograma: (unidad, valor) => unidad.idCronograma === valor,
  numero: (unidad, valor) => String(unidad.orden ?? '') === valor,
  nombre: (unidad, valor) => unidad.nombre === valor,
  // Basta con que la unidad tenga algún día en el rango. Su primer y su último
  // día hacen parte de ella.
  desde: (unidad, valor) => unidad.fechaFin >= valor,
  hasta: (unidad, valor) => unidad.fechaInicio <= valor,
});

export const hayFiltrosUnidad = (filtros) =>
  Object.keys(CUMPLE).some((campo) => Boolean(filtros[campo]));

export function filtrarUnidades(unidades, filtros) {
  return unidades.filter((unidad) =>
    Object.entries(CUMPLE).every(
      ([campo, cumple]) => !filtros[campo] || cumple(unidad, filtros[campo]),
    ),
  );
}

// Filtros que describen una unidad, para llegar a ella desde un enlace.
export function filtrosDeUnidad(unidad) {
  return {
    ...FILTROS_UNIDAD_VACIOS,
    cronograma: unidad.idCronograma,
    numero: String(unidad.orden ?? ''),
    nombre: unidad.nombre,
  };
}

const OPCION = Object.freeze({
  cronograma: (u) => ({ value: u.idCronograma, label: u.nombreCronograma }),
  numero: (u) => ({ value: String(u.orden ?? ''), label: `Unidad ${u.orden}` }),
  nombre: (u) => ({ value: u.nombre, label: u.nombre }),
});

function opcionesDe(campo, unidades) {
  const porValor = new Map(
    unidades
      .map(OPCION[campo])
      .filter(({ value }) => value)
      .map((opcion) => [opcion.value, opcion]),
  );

  return [...porValor.values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'es', { numeric: true }),
  );
}

/*
 * Opciones de cada filtro. El número y el nombre solo dependen del cronograma:
 * si se limitaran entre sí, con uno elegido el otro mostraría una sola unidad.
 */
export function opcionesFiltros(unidades, filtros) {
  const { cronograma, numero, nombre } = filtros;
  const delCronograma = filtrarUnidades(unidades, { cronograma });

  return {
    cronograma: opcionesDe('cronograma', unidades),
    numero: opcionesDe('numero', delCronograma),
    nombre: opcionesDe('nombre', delCronograma),
    // Días con unidad, para marcarlos en el calendario.
    periodos: filtrarUnidades(unidades, { cronograma, numero, nombre }).map(
      ({ fechaInicio, fechaFin }) => ({ desde: fechaInicio, hasta: fechaFin }),
    ),
  };
}

// Aplica un cambio y quita el número o el nombre que ya no correspondan a
// ninguna unidad, para no dejar una búsqueda imposible.
export function cambiarFiltros(unidades, filtros, cambios) {
  const nuevos = { ...filtros, ...cambios };
  const base = {
    cronograma: nuevos.cronograma,
    numero: cambios.numero ?? '',
    nombre: cambios.nombre ?? '',
  };

  for (const campo of ['numero', 'nombre']) {
    const prueba = { ...base, [campo]: nuevos[campo] };
    if (filtrarUnidades(unidades, prueba).length > 0) {
      base[campo] = nuevos[campo];
    } else {
      nuevos[campo] = '';
    }
  }
  return nuevos;
}

/*
 * Qué unidades pide la dirección: `idDirecto` (enlace desde el cronograma) o
 * los filtros. `ids: null` = sin filtro de unidad. Sin unidades (aún cargan o
 * falló la consulta) solo se puede aplicar el enlace directo.
 */
export function resolverUnidades({ unidades, idDirecto, filtros }) {
  if (idDirecto) {
    const unidad = unidades?.find(({ id }) => id === idDirecto);
    return {
      filtros: unidad ? filtrosDeUnidad(unidad) : FILTROS_UNIDAD_VACIOS,
      ids: [idDirecto],
    };
  }
  if (!unidades?.length || !hayFiltrosUnidad(filtros)) {
    return { filtros, ids: null };
  }
  return { filtros, ids: filtrarUnidades(unidades, filtros).map((u) => u.id) };
}

// Flujos que cumplen, por páginas. Una página que ya no existe pasa a la última.
export function paginarFlujos(flujos, { ids, estado, page, pageSize }) {
  const cumplen = flujos.filter(
    (flujo) =>
      (ids === null || ids.includes(flujo.idUnidadTemporal)) &&
      (!estado || flujo.estado === estado),
  );
  const totalPages = Math.max(1, Math.ceil(cumplen.length / pageSize));
  const actual = Math.min(page, totalPages);

  return {
    items: cumplen.slice((actual - 1) * pageSize, actual * pageSize),
    page: actual,
    totalPages,
    total: cumplen.length,
  };
}
