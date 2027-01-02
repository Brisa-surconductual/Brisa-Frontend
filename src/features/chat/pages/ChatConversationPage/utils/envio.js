import { TIPO_ENTRADA } from '../../../types/index.js';
import { capturadaEn as capturadaEnAhora } from '../../../utils/capturadaEn.js';
import { nuevoUuid } from '../../../utils/nuevoUuid.js';

// Contrato vigente del POST (RF-30): sin operación sin conexión (ADR-0005).
const ESTADO_CONECTIVIDAD_EN_LINEA = 'EN_LINEA';

export const esNodoInformativo = (nodo) =>
  !nodo.entrada || nodo.entrada.tipo === TIPO_ENTRADA.CONTINUAR;

// D19: el generador vive en utils/nuevoUuid.js (lo comparte la cola sin
// conexión). El comportamiento del envío en línea no cambia.
export const nuevoIdRespuesta = nuevoUuid;

// D6 y D7: cada respuesta distinta lleva un id_interaccion nuevo; el
// reintento reusa este mismo objeto (mismo id, misma secuencia y misma
// hora). CA-27-6: el nodo informativo envía CONTINUAR con valor null.
// RF-30: `secuencia` es la última conocida + 1; los recursos que no se
// pudieron mostrar viajan en `recursos_no_presentados` (null si ninguno).
export function crearCuerpo(
  nodo,
  valor,
  {
    secuencia,
    recursosNoPresentados = [],
    idInteraccion = nuevoIdRespuesta(),
    timestamp = capturadaEnAhora(),
  } = {},
) {
  const informativo = esNodoInformativo(nodo);

  return Object.freeze({
    id_interaccion: idInteraccion,
    id_nodo: nodo.idNodo,
    secuencia,
    tipo_entrada: informativo ? TIPO_ENTRADA.CONTINUAR : nodo.entrada.tipo,
    valor: informativo ? null : valor,
    timestamp_interaccion: timestamp,
    estado_conectividad: ESTADO_CONECTIVIDAD_EN_LINEA,
    recursos_no_presentados:
      recursosNoPresentados.length > 0 ? [...recursosNoPresentados] : null,
  });
}
