export const STUDENT_MODULE = Object.freeze({
  CHAT: 'CHAT',
  DIARIO: 'DIARIO',
  PROGRESO: 'PROGRESO',
  MASCOTA: 'MASCOTA',
});

/*
 * Catálogo de módulos del programa. Los que traen `to` ya tienen
 * pantalla de entrada y se muestran como enlace; el resto aún no
 * está construido: `release` indica el módulo del proyecto que
 * lo habilitará. Es un dato interno del equipo: no se muestra.
 */
export const STUDENT_MODULES = Object.freeze([
  Object.freeze({
    id: STUDENT_MODULE.CHAT,
    name: 'Chat',
    description: 'Actividades psicoeducativas',
    release: 'M03',
    to: '/app/estudiante/chat',
  }),

  Object.freeze({
    id: STUDENT_MODULE.DIARIO,
    name: 'Diario',
    description: 'Registro libre de situaciones',
    release: 'M02',
    // RF-47: el historial, desde donde se escribe una entrada (RF-40).
    to: '/app/estudiante/diario',
  }),

  Object.freeze({
    id: STUDENT_MODULE.PROGRESO,
    name: 'Progreso',
    description: 'Tu racha, tu consumo y cómo vas en el programa',
    release: 'M05',
    // RF-73: resumen «Mi progreso», con acceso a frecuencia, logros e histórico.
    to: '/app/estudiante/progreso',
  }),

  Object.freeze({
    id: STUDENT_MODULE.MASCOTA,
    name: 'Mascota',
    description: 'Gamificación y storytelling',
    release: 'M06',
  }),
]);

/*
 * «Otras herramientas para ti»: el chat tiene su propia tarjeta
 * principal en el inicio y no se repite en la cuadrícula. Cada
 * herramienta conserva su disponibilidad real (`to`).
 */
export const STUDENT_TOOL_MODULES = Object.freeze(
  STUDENT_MODULES.filter(({ id }) => id !== STUDENT_MODULE.CHAT),
);
