import { NOTIFICATION_PREFERENCE_TEXT as TEXT } from '../types/notificationPreferenceText.js';

// Respuesta del backend → modelo de la interfaz.
export function toPreference(data) {
  return {
    enabled: data?.activas !== false,
    updatedAt: data?.actualizado_en ?? null,
  };
}

// Mensaje tras guardar. Encender no cancela nada; apagar puede cancelar avisos.
export function savedNotice(enabled, canceled = 0) {
  if (enabled) return TEXT.saved.on;

  return canceled > 0 ? TEXT.saved.offCanceled(canceled) : TEXT.saved.off;
}

// El interruptor solo responde cuando ya cargó y no hay un guardado en curso
// (evita el doble clic).
export function canToggle({ enabled, isSaving }) {
  return !isSaving && enabled !== null;
}

// Valor que muestra el interruptor al terminar el guardado: lo que confirma el
// backend, o el valor previo si falló (reversión del cambio optimista).
export function enabledAfterSave({ previous, data, failed }) {
  return failed ? previous : toPreference(data).enabled;
}

// Solo el estudiante recibe la advertencia al apagar; el equipo apaga directo.
export function needsDisableWarning({ nextEnabled, warnOnDisable }) {
  return !nextEnabled && warnOnDisable;
}
