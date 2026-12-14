import { useEffect, useState } from 'react';

import { crearFlujoSos } from '../../../api/arbol/crearFlujoSos.js';
import { listarTodosLosFlujos } from '../../../api/arbol/listarTodosLosFlujos.js';
import {
  describirErrorAdmin,
  mapFlujo,
  validarNombreFlujo,
} from '../../../services/flujosAdmin.js';
import { ESTADO_FLUJO } from '../../../types/estadoFlujo.js';
import { MODALIDAD_FLUJO_SOS } from '../../../types/sos.js';

const SIN_CREACION = Object.freeze({ status: 'idle', message: '' });

export function useSosFlowsPage() {
  const [lista, setLista] = useState({
    status: 'loading',
    flujos: [],
    loadError: '',
  });
  const [nombre, setNombre] = useState('');
  const [nombreError, setNombreError] = useState('');
  const [creation, setCreation] = useState(SIN_CREACION);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelado = false;

    listarTodosLosFlujos({ modalidad: MODALIDAD_FLUJO_SOS })
      .then((filas) => {
        if (cancelado) return;
        const flujos = filas
          .map(mapFlujo)
          .sort((a, b) => b.version - a.version);
        setLista({ status: 'ready', flujos, loadError: '' });
      })
      .catch((error) => {
        if (cancelado) return;
        setLista({
          status: 'error',
          flujos: [],
          loadError: describirErrorAdmin(error),
        });
      });

    return () => {
      cancelado = true;
    };
  }, [reloadKey]);

  const borrador =
    lista.flujos.find((flujo) => flujo.estado === ESTADO_FLUJO.BORRADOR) ??
    null;

  async function createFlow() {
    if (borrador) return;

    const mensaje = validarNombreFlujo(nombre);
    if (mensaje) {
      setNombreError(mensaje);
      return;
    }

    setCreation({ status: 'saving', message: '' });
    try {
      const creado = mapFlujo(await crearFlujoSos({ nombre: nombre.trim() }));
      setNombre('');
      setCreation({
        status: 'success',
        message: `Flujo «${creado.nombre}» creado como borrador (versión ${creado.version}).`,
      });
      setReloadKey((key) => key + 1);
    } catch (error) {
      setCreation({ status: 'error', message: describirErrorAdmin(error) });
    }
  }

  return {
    ...lista,
    nombre,
    nombreError,
    creation,
    borrador,
    changeNombre: (valor) => {
      setNombre(valor);
      setNombreError('');
    },
    createFlow,
    retry: () => {
      setLista({ status: 'loading', flujos: [], loadError: '' });
      setReloadKey((key) => key + 1);
    },
  };
}
