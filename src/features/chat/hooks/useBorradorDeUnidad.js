import { useEffect, useState } from 'react';

import { listarFlujos } from '../api/arbol/listarFlujos.js';
import { mapFlujo } from '../services/flujosAdmin.js';
import { ESTADO_FLUJO } from '../types/estadoFlujo.js';
import { MODALIDAD } from '../types/estadosChat.js';

/*
 * Una unidad temporal tiene a lo sumo un flujo en borrador (el backend
 * responde 409 BORRADOR_EXISTENTE_EN_UNIDAD). Devuelve ese borrador para
 * deshabilitar «Crear flujo» y «Crear nueva versión» y ofrecer abrirlo:
 * `undefined` mientras consulta (o sin unidad), `null` si no hay.
 * Si la consulta falla se deja `null`: el backend sigue aplicando la regla.
 * `recargar` vuelve a consultar, por ejemplo tras un 409.
 */
export function useBorradorDeUnidad(idUnidad) {
  const [consulta, setConsulta] = useState({ clave: '', borrador: undefined });
  const [vuelta, setVuelta] = useState(0);
  const clave = `${idUnidad ?? ''}|${vuelta}`;

  useEffect(() => {
    if (!idUnidad) return undefined;

    let cancelado = false;

    listarFlujos({
      modalidad: MODALIDAD.GRUPAL,
      estado: ESTADO_FLUJO.BORRADOR,
      idUnidadTemporal: idUnidad,
      page: 1,
      pageSize: 1,
    })
      .then(({ items }) => {
        if (!cancelado) {
          setConsulta({
            clave,
            borrador: items.length > 0 ? mapFlujo(items[0]) : null,
          });
        }
      })
      .catch(() => {
        if (!cancelado) setConsulta({ clave, borrador: null });
      });

    return () => {
      cancelado = true;
    };
  }, [idUnidad, clave]);

  return {
    borrador:
      idUnidad && consulta.clave === clave ? consulta.borrador : undefined,
    recargar: () => setVuelta((n) => n + 1),
  };
}
