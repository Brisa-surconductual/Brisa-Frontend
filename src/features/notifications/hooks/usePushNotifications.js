import { useEffect, useSyncExternalStore } from 'react';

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
    activate: store.activate,
    dismiss: store.dismiss,
  };
}
