// Textos del aviso de notificaciones (en español, tal como los ve la persona).
export const NOTIFICATIONS_BANNER_TEXT = Object.freeze({
  inactive: {
    title: 'Recibe mensajes de acompañamiento',
    body: 'Activa las notificaciones para recibir mensajes de Brisa, incluso con la app cerrada. Puedes desactivarlas cuando quieras.',
    action: 'Activar notificaciones',
    later: 'Ahora no',
  },
  // Equipo (ADMINISTRATIVO y COORDINADOR_PSI, RF-94): solo cambia la invitación.
  inactiveTeam: {
    title: 'Recibe los avisos del equipo',
    body: 'Activa las notificaciones para recibir avisos de Brisa, como la llegada de nuevos estudiantes, en este dispositivo y con la app cerrada. Puedes desactivarlas cuando quieras.',
    action: 'Activar notificaciones',
    later: 'Ahora no',
  },
  activating: 'Activando...',
  error: {
    title: 'No pudimos activar las notificaciones',
    generic: 'Algo salió mal. Intenta de nuevo en un momento.',
    offline: 'Revisa tu conexión a internet e intenta de nuevo.',
    retry: 'Intentar de nuevo',
  },
  blocked: {
    title: 'Las notificaciones están bloqueadas',
    browser:
      'Para activarlas, toca el candado junto a la dirección de Brisa, entra a Notificaciones y elige Permitir. Luego vuelve a abrir Brisa.',
    ios: 'Para activarlas, abre Ajustes, entra a Notificaciones, busca Brisa y activa Permitir notificaciones.',
    understood: 'Entendido',
  },
  needsInstall: {
    title: 'Instala Brisa para recibir notificaciones',
    body: 'En iPhone y iPad las notificaciones funcionan cuando Brisa está agregada a la pantalla de inicio. Toca los tres puntos «⋯», luego Compartir y elige Agregar a pantalla de inicio.',
    understood: 'Entendido',
  },
});
