import { describe, expect, it } from 'vitest';

import {
  ESTADO_OFFLINE,
  estadoInicialOffline,
  selectEspera,
  selectItems,
  selectNodoFormulario,
} from '../../pages/ChatOfflinePage/utils/offlineState.js';

import { decidirRespuestaOffline } from './motorOffline.js';
import { aNodoInterfaz, enEspera } from './nodoPaquete.js';

const ABRE = '2026-12-09T05:00:00.000Z';
const ANTES = new Date('2026-12-09T04:59:59.000Z');
const DESPUES = new Date(ABRE);

const nodo = (id, extra = {}) => ({
  id_nodo: id,
  tipo_nodo: 'MENSAJE',
  es_terminal: false,
  bloques: [{ orden: 1, tipo: 'TEXTO', texto: id }],
  entrada: null,
  validacion: null,
  transiciones: [
    {
      orden_evaluacion: 1,
      operador: 'SIEMPRE',
      valor_condicion: null,
      id_nodo_destino: 'manana',
    },
  ],
  ...extra,
});
const MANANA = nodo('manana', {
  disponibilidad: { habilitado: false, habilita_aprox: ABRE },
});
const PAQUETE = { nodos: [nodo('hoy'), MANANA] };

describe('día del nodo sin conexión', () => {
  it('antes de su día no muestra contenido ni formulario', () => {
    const preparado = aNodoInterfaz(MANANA, ANTES);
    const state = {
      ...estadoInicialOffline,
      estado: ESTADO_OFFLINE.LISTO,
      actual: preparado,
    };

    expect(enEspera(preparado.nodo)).toBe(true);
    expect(preparado.nodo.bloques).toEqual([]);
    expect(selectItems(state)).toEqual([]);
    expect(selectNodoFormulario(state)).toBeNull();
    expect(selectEspera(state).habilitaAprox).toBe(ABRE);
  });

  it('al llegar su día se habilita sin volver a descargar', () => {
    const { nodo: abierto } = aNodoInterfaz(MANANA, DESPUES);

    expect(enEspera(abierto)).toBe(false);
    expect(abierto.bloques).toHaveLength(1);
  });

  it('permite responder el nodo de hoy aunque el siguiente espere', () => {
    expect(decidirRespuestaOffline(PAQUETE, 'hoy', null, ANTES)).toMatchObject({
      tipo: 'AVANZAR',
      idNodoDestino: 'manana',
    });
  });

  it('no encola la respuesta de un nodo en espera', () => {
    expect(
      decidirRespuestaOffline(PAQUETE, 'manana', null, ANTES),
    ).toMatchObject({ tipo: 'BLOQUEO', codigo: 'NODO_EN_ESPERA' });
    expect(decidirRespuestaOffline(PAQUETE, 'manana', null, DESPUES).tipo).toBe(
      'AVANZAR',
    );
  });

  it('en espera sin fecha conocida sigue cerrado', () => {
    const sinFecha = {
      ...MANANA,
      disponibilidad: { habilitado: false, habilita_aprox: null },
    };
    expect(enEspera(aNodoInterfaz(sinFecha, DESPUES).nodo)).toBe(true);
  });
});
