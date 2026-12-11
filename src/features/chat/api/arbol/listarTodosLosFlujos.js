import { listarFlujos } from './listarFlujos.js';

// Máximo que admite el backend por página.
const PAGE_SIZE = 100;

// Todos los flujos que cumplen el filtro, página por página: el backend solo
// filtra por una unidad, así que la búsqueda por varias se hace en el cliente.
export async function listarTodosLosFlujos(filtro = {}) {
  const todos = [];

  for (let page = 1; ; page += 1) {
    const { items, meta } = await listarFlujos({
      ...filtro,
      page,
      pageSize: PAGE_SIZE,
    });
    todos.push(...items);

    if (items.length === 0 || todos.length >= meta.total) return todos;
  }
}
