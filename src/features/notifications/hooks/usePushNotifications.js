import { useEffect, useSyncExternalStore } from 'react';

import { isOfflineError } from '../services/pushSupport.js';
import { pushStore } from '../utils/pushStore.js';

// Estado de las notificaciones push de este dispositivo. Al montarse revisa
// que la suscripción siga vigente y escucha los cambios del service worker.
export function usePushNotifications(store = pushStore) {
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  useEffect(() => {
    void store.reconcile();

    return store.listen();
  }, [store]);

  return {
    ...state,
    offline: isOfflineError(state.errorCode),
    activate: store.activate,
    dismiss: store.dismiss,
  };
}
