// Código que genera el chat en el cliente, no el backend: la respuesta llegó
// sin la forma del contrato. SIN_CONEXION y DESCONOCIDO son de
// `API_ERROR_CLIENTE` (`shared/utils/apiError.js`).
export const CHAT_CLIENT_ERROR = Object.freeze({
  RESPUESTA_INVALIDA: 'RESPUESTA_INVALIDA',
});

// RF-25: rechazo al editar un nodo; `detalles.transiciones` trae las que se
// eliminarían.
export const CODIGO_ERROR_NODO = Object.freeze({
  TRANSICIONES_AFECTADAS: 'TRANSICIONES_AFECTADAS',
});

// Dónde se muestra cada error en la interfaz.
export const CATEGORIA_ERROR_CHAT = Object.freeze({
  INICIALIZACION: 'INICIALIZACION',
  VALIDACION: 'VALIDACION',
  FLUJO: 'FLUJO',
  SINCRONIZACION: 'SINCRONIZACION',
  PRECARGA: 'PRECARGA',
});

const { INICIALIZACION, VALIDACION, FLUJO, SINCRONIZACION, PRECARGA } =
  CATEGORIA_ERROR_CHAT;

// Regla del equipo: todo 5xx es reintentable y ningún 4xx lo es.
const error = (httpStatus, categoria, extra) =>
  Object.freeze({
    httpStatus,
    categoria,
    reintentable: httpStatus >= 500,
    ...extra,
  });

// Llave = `codigo` del cuerpo de error (contrato 1.3).
export const CHAT_ERROR_CODE = Object.freeze({
  // Contrato 3: iniciar o reanudar sesión
  NO_AUTENTICADO: error(401, INICIALIZACION),
  FLUJO_NO_DISPONIBLE: error(404, INICIALIZACION),
  MODALIDAD_NO_CONFIGURADA: error(404, INICIALIZACION),
  PERFIL_CLINICO_INCOMPLETO: error(409, INICIALIZACION),
  ARBOL_PERSONALIZADO_NO_CONFIGURADO: error(404, INICIALIZACION),
  ARBOL_PERSONALIZADO_NO_PUBLICADO: error(409, INICIALIZACION),
  SIN_UNIDAD_TEMPORAL_VIGENTE: error(422, INICIALIZACION),
  ESTADO_CONVERSACIONAL_INCONSISTENTE: error(500, INICIALIZACION),
  PERFIL_CLINICO_NO_DISPONIBLE: error(500, INICIALIZACION),
  ARBOL_NO_DISPONIBLE: error(500, INICIALIZACION),

  // Códigos que el backend emite hoy en POST /chat/sesiones/iniciar
  SIN_CRONOGRAMA: error(422, INICIALIZACION),
  PERFIL_INCOMPLETO: error(409, INICIALIZACION),
  SIN_FLUJO_PUBLICADO: error(404, INICIALIZACION),
  UNIDAD_NO_INICIADA: error(409, INICIALIZACION),
  FLUJO_NO_PUBLICADO: error(409, INICIALIZACION),
  NODO_INICIAL_NO_DISPONIBLE: error(500, INICIALIZACION),
  ERROR_CARGA_ARBOL: error(500, INICIALIZACION),
  NODO_ACTUAL_NO_DISPONIBLE: error(500, INICIALIZACION),
  NODO_FUERA_DE_FLUJO: error(500, INICIALIZACION),

  // Contrato 4: obtener el nodo actual
  SESION_NO_ENCONTRADA: error(404, FLUJO),
  NODO_NO_ENCONTRADO: error(404, FLUJO),
  CONTENIDO_NODO_NO_DISPONIBLE: error(500, FLUJO),
  SESION_ERROR_CONFIGURACION: error(409, FLUJO),

  // Contrato 5: errores de validación, bajo el campo
  RESPUESTA_OBLIGATORIA: error(400, VALIDACION),
  TIPO_DATO_INVALIDO: error(400, VALIDACION),
  FORMATO_INVALIDO: error(400, VALIDACION),
  FUERA_DE_RANGO: error(400, VALIDACION),
  OPCION_NO_VALIDA: error(400, VALIDACION),
  TIPO_ENTRADA_NO_CORRESPONDE: error(400, VALIDACION),
  NODO_SIN_ENTRADA: error(403, VALIDACION),

  // Contrato 5: errores del flujo
  NODO_NO_ES_ACTUAL: error(409, FLUJO),
  // Contrato 5 y D6: la interacción ya estaba registrada
  INTERACCION_DUPLICADA: error(409, FLUJO, { tratarComoExito: true }),
  INTERACCION_INCOMPLETA: error(422, FLUJO),
  NODO_DESTINO_INVALIDO: error(404, FLUJO),
  TRANSICION_NO_DETERMINADA: error(500, FLUJO),
  INTERACCION_NO_ALMACENADA: error(500, FLUJO),
  PERFIL_CLINICO_NO_ALMACENADO: error(500, FLUJO),

  // Etapa 2 (Taiga #250): POST /chat/sesiones/:id/respuestas (RF-27 a
  // RF-29). Los de la Etapa 1 se conservan (D14): el catálogo se consulta
  // por clave y un grep de imports no detecta esos usos.
  FORMATO_INCORRECTO: error(400, VALIDACION),
  VALOR_NO_PERMITIDO: error(400, VALIDACION),
  TIPO_ENTRADA_NO_PERMITIDO: error(400, FLUJO),
  NODO_TERMINAL: error(409, FLUJO),
  NODO_EN_ESPERA_CRONOGRAMA: error(409, FLUJO),
  NODO_DESACTUALIZADO: error(409, FLUJO),
  SESION_NO_ACTIVA: error(409, FLUJO),
  CAPTURA_FUERA_DE_GRUPAL: error(409, FLUJO),
  SIN_TRANSICION: error(500, FLUJO),
  DESTINO_INVALIDO: error(500, FLUJO),
  ERROR_PERFIL: error(500, FLUJO),

  // RF-37: catálogo vigente del filtro conversacional del backend
  // (`catalogo-errores-conversacionales.ts`). El texto lo da el backend.
  PARAMETRO_INVALIDO: error(400, VALIDACION),
  SIN_COINCIDENCIA: error(400, VALIDACION),
  CSRF_INVALIDO: error(403, FLUJO),
  NODO_INEXISTENTE: error(404, FLUJO),
  ESTADO_INCONSISTENTE: error(409, FLUJO),
  SESION_NO_REANUDABLE: error(409, FLUJO),
  SECUENCIA_FUERA_DE_ORDEN: error(409, FLUJO),
  ID_INTERACCION_REUTILIZADA: error(409, FLUJO),
  HISTORIAL_INCONSISTENTE: error(422, FLUJO),
  LIMITE_REPORTES: error(429, FLUJO),
  ERROR_PERSISTENCIA: error(500, FLUJO),
  CONTENIDO_NO_DISPONIBLE: error(500, FLUJO),
  RECURSO_NO_DISPONIBLE: error(503, FLUJO),

  // Contrato 6.1: precarga
  SESION_NO_INICIALIZADA: error(422, PRECARGA),
  UNIDAD_TEMPORAL_NO_DETERMINADA: error(422, PRECARGA),
  ARBOL_NO_DISPONIBLE_PRECARGA: error(503, PRECARGA),

  // Contrato 7.2: sincronización del lote completo
  SINCRONIZACION_INTERRUMPIDA: error(503, SINCRONIZACION),
  SINCRONIZACION_FALLIDA: error(500, SINCRONIZACION),
});
