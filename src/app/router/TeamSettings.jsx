import { NotificationPreferenceSwitch } from '@/features/notifications/index.js';

import { CoordinatorAccessSettings } from './CoordinatorAccessSettings.jsx';

/*
 * Ajustes de la cuenta del equipo en ?tab=AJUSTES. Vive en app/router porque
 * compone dos features, que no se importan entre sí. El interruptor de
 * notificaciones (RF-96) es de los dos roles; sin advertencia al apagar, esa
 * es solo del estudiante. El acceso individual es solo de COORDINADOR_PSI.
 */
export function TeamSettings() {
  return (
    <>
      <NotificationPreferenceSwitch isTeam />
      <CoordinatorAccessSettings />
    </>
  );
}
