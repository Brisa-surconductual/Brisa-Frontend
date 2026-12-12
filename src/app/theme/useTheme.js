import { useSyncExternalStore } from 'react';

import { themeStore } from './themeStore.js';

export function useTheme(store = themeStore) {
  const { preferencia, errorGuardado } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  return {
    preferencia,
    errorGuardado,
    setPreferencia: store.setPreferencia,
  };
}
