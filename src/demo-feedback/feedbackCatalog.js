// TEMPORAL (demos con psicología). Módulo y acciones evaluables según la
// ruta. Se recorre en orden: los prefijos más específicos van primero.
const GENERAL = 'Navegación general / otro';

export const FEEDBACK_MODULES = Object.freeze([
  {
    prefix: '/app/estudiante/chat',
    modulo: 'Chat (M03)',
    acciones: [
      'Iniciar sesión conversacional',
      'Responder preguntas del chat',
      'Retomar una sesión',
      'Uso sin conexión',
      'Lectura de los mensajes',
    ],
  },
  {
    prefix: '/app/estudiante/sos',
    modulo: 'SOS craving (M03)',
    acciones: ['Activar SOS', 'Intervención de 60 segundos', 'Cierre del SOS'],
  },
  {
    prefix: '/app/estudiante/diario',
    modulo: 'Diario (M02)',
    acciones: [
      'Escribir una entrada',
      'Elegir estado emocional',
      'Registrar deseo de consumo',
      'Usar sugerencias',
    ],
  },
  {
    prefix: '/app/estudiante/cronograma',
    modulo: 'Cronograma (M04)',
    acciones: ['Consultar contenido vigente', 'Abrir un recurso'],
  },
  {
    prefix: '/app/estudiante',
    modulo: 'Inicio estudiante',
    acciones: ['Navegar entre módulos', 'Entender la pantalla de inicio'],
  },
  {
    prefix: '/app/administrativo/cronograma',
    modulo: 'Cronograma administrativo (M04)',
    acciones: [
      'Crear cronograma',
      'Crear o editar unidad temporal',
      'Asociar contenido a una unidad',
      'Gestionar contenidos y recursos',
      'Gestionar pausas',
      'Consultar progreso de participantes',
    ],
  },
  {
    prefix: '/app/administrativo/cohortes',
    modulo: 'Cohortes y seguimiento (M08)',
    acciones: [
      'Crear o editar cohorte',
      'Gestionar participantes',
      'Seguimiento de un participante',
      'Vistas agregadas (conductual, narrativa, notificaciones)',
      'Evolución temporal',
      'Atender alertas',
    ],
  },
  {
    prefix: '/app/administrativo/chat',
    modulo: 'Chat administrativo (M03)',
    acciones: [
      'Configurar modalidad',
      'Gestionar flujos grupales',
      'Gestionar árboles conversacionales',
      'Gestionar variables',
      'Consultar trazabilidad de sesiones',
    ],
  },
  {
    prefix: '/app/administrativo/auditoria',
    modulo: 'Bitácora de auditoría (M08)',
    acciones: ['Consultar la bitácora', 'Filtrar registros'],
  },
  {
    prefix: '/app/administrativo',
    modulo: 'Panel administrativo (M08)',
    acciones: ['Navegar el panel', 'Leer indicadores'],
  },
  {
    prefix: '/registro',
    modulo: 'Registro (M01)',
    acciones: [
      'Crear cuenta',
      'Consentimiento informado',
      'Línea base',
      'Revisión de datos',
      'Reconsentimiento',
    ],
  },
  {
    prefix: '/',
    modulo: 'Acceso (M01)',
    acciones: ['Iniciar sesión', 'Recuperar contraseña', 'Página inicial'],
  },
]);

function coincide(pathname, prefix) {
  if (prefix === '/') return true;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function resolveFeedbackModule(pathname) {
  const encontrado = FEEDBACK_MODULES.find(({ prefix }) =>
    coincide(pathname, prefix),
  );

  return {
    modulo: encontrado.modulo,
    acciones: [...encontrado.acciones, GENERAL],
  };
}
