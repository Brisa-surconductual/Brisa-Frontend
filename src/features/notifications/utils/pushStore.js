import { toApiError, API_ERROR_CLIENTE } from '@/shared/utils/apiError.js';

import { checkPushSubscription } from '../api/checkPushSubscription.js';
import { registerPushSubscription } from '../api/registerPushSubscription.js';
import { removePushSubscription } from '../api/removePushSubscription.js';
import { getInitialPushStatus, isIos } from '../services/pushSupport.js';
import { toRegisterBody } from '../services/subscriptionPayload.js';
import { urlBase64ToUint8Array } from '../services/vapidKey.js';
import { PUSH_MESSAGE } from '../types/pushMessages.js';
import { PUSH_PERMISSION, PUSH_STATUS } from '../types/pushStatus.js';

import { onServiceWorkerMessage } from './serviceWorkerMessages.js';

export const PUSH_STORAGE_KEY = Object.freeze({
  ENDPOINT: 'brisa.push.endpoint',
  DISMISSED_UNTIL: 'brisa.push.dismissedUntil',
});

// Tras «Ahora no» no se vuelve a insistir durante este tiempo.
export const DISMISS_DAYS = 7;
// El cierre de sesión nunca espera más que esto a la baja en el servidor.
export const DEACTIVATE_TIMEOUT_MS = 3000;
export const ACTIVATION_ERROR = 'ACTIVACION_FALLIDA';

const DAY_MS = 24 * 60 * 60 * 1000;

// Fallo del navegador (no de la API): no debe confundirse con «sin conexión».
class BrowserPushError extends Error {}

const defaultApi = Object.freeze({
  register: registerPushSubscription,
  check: checkPushSubscription,
  remove: removePushSubscription,
});

function safeStorage(storage) {
  return {
    get(key) {
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        storage?.setItem(key, value);
      } catch {
        // Sin almacenamiento disponible: se pierde solo la optimización.
      }
    },
    remove(key) {
      try {
        storage?.removeItem(key);
      } catch {
        // Ídem.
      }
    },
  };
}

// Suscripciones push de ESTE dispositivo. Todo se recibe por parámetro para
// probarlo sin navegador (ADR-0002). El permiso se pide solo desde
// `activate()`, que debe llamarse directamente desde un toque de la persona.
export function createPushStore({
  win,
  storage,
  api = defaultApi,
  vapidPublicKey,
  now = Date.now,
} = {}) {
  const store = safeStorage(storage);

  function readDismissed() {
    return Number(store.get(PUSH_STORAGE_KEY.DISMISSED_UNTIL)) > now();
  }

  let state = Object.freeze({
    status: getInitialPushStatus(win, vapidPublicKey),
    dismissed: readDismissed(),
    errorCode: null,
    ios: isIos(win),
  });
  let listening = false;
  const listeners = new Set();

  function setState(next) {
    state = Object.freeze({ ...state, ...next });
    listeners.forEach((listener) => listener());
  }

  const permission = () => win?.Notification?.permission;

  async function getRegistration() {
    return await win.navigator.serviceWorker.ready;
  }

  async function subscribe(registration) {
    return await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  // Suscripción vigente del navegador o una nueva. Con el permiso concedido
  // no pregunta nada.
  async function ensureSubscription() {
    try {
      const registration = await getRegistration();

      return (
        (await registration.pushManager.getSubscription()) ??
        (await subscribe(registration))
      );
    } catch (error) {
      throw new BrowserPushError('push', { cause: error });
    }
  }

  // Deja el servidor igual que el navegador: guarda la suscripción y, si la
  // anterior era otra, le dice cuál reemplaza.
  async function syncRegistration(subscription) {
    const previous = store.get(PUSH_STORAGE_KEY.ENDPOINT);

    await api.register(toRegisterBody(subscription, previous));
    store.set(PUSH_STORAGE_KEY.ENDPOINT, subscription.endpoint);
  }

  async function forgetServerSide(endpoint) {
    if (!endpoint) return;

    try {
      await api.remove(endpoint);
    } catch {
      // Si no se pudo, el servicio push la dará de baja con 404/410.
    }
  }

  const instance = {
    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },

    getSnapshot() {
      return state;
    },

    // Se llama al montar el layout del estudiante: el navegador pudo rotar o
    // borrar la suscripción desde la última vez.
    async reconcile() {
      const { status } = state;

      if (
        status === PUSH_STATUS.UNSUPPORTED ||
        status === PUSH_STATUS.NEEDS_INSTALL ||
        status === PUSH_STATUS.ACTIVATING
      ) {
        return;
      }

      const stored = store.get(PUSH_STORAGE_KEY.ENDPOINT);

      if (permission() !== PUSH_PERMISSION.GRANTED) {
        // Permiso revocado o restablecido: la suscripción ya no sirve.
        if (stored) {
          await forgetServerSide(stored);
          store.remove(PUSH_STORAGE_KEY.ENDPOINT);
        }

        setState({
          status:
            permission() === PUSH_PERMISSION.DENIED
              ? PUSH_STATUS.BLOCKED
              : PUSH_STATUS.INACTIVE,
        });

        return;
      }

      try {
        const subscription = await ensureSubscription();

        if (subscription.endpoint !== stored) {
          await syncRegistration(subscription);
        } else {
          const { suscrita } = await api.check(subscription.endpoint);

          if (!suscrita) await syncRegistration(subscription);
        }

        setState({ status: PUSH_STATUS.ACTIVE, errorCode: null });
      } catch (error) {
        // Sin conexión no se sabe nada: se reintenta en la próxima apertura.
        const offline =
          !(error instanceof BrowserPushError) &&
          toApiError(error).codigo === API_ERROR_CLIENTE.SIN_CONEXION;

        setState({
          status: offline ? PUSH_STATUS.ACTIVE : PUSH_STATUS.INACTIVE,
        });
      }
    },

    // Debe invocarse sincrónicamente desde el toque: el primer `await` ya es
    // la petición de permiso.
    async activate() {
      if (
        state.status !== PUSH_STATUS.INACTIVE &&
        state.status !== PUSH_STATUS.ERROR
      ) {
        return;
      }

      setState({ status: PUSH_STATUS.ACTIVATING, errorCode: null });

      try {
        const result =
          permission() === PUSH_PERMISSION.GRANTED
            ? PUSH_PERMISSION.GRANTED
            : await win.Notification.requestPermission();

        if (result === PUSH_PERMISSION.DENIED) {
          setState({ status: PUSH_STATUS.BLOCKED });

          return;
        }

        if (result !== PUSH_PERMISSION.GRANTED) {
          // Cerró el aviso del navegador sin decidir: puede volver a intentar.
          setState({ status: PUSH_STATUS.INACTIVE });

          return;
        }

        const subscription = await ensureSubscription();

        await syncRegistration(subscription);
        store.remove(PUSH_STORAGE_KEY.DISMISSED_UNTIL);
        setState({
          status: PUSH_STATUS.ACTIVE,
          dismissed: false,
          errorCode: null,
        });
      } catch (error) {
        const codigo =
          error instanceof BrowserPushError
            ? ACTIVATION_ERROR
            : toApiError(error).codigo;

        setState({
          status: PUSH_STATUS.ERROR,
          errorCode:
            codigo === API_ERROR_CLIENTE.DESCONOCIDO
              ? ACTIVATION_ERROR
              : codigo,
        });
      }
    },

    dismiss() {
      store.set(
        PUSH_STORAGE_KEY.DISMISSED_UNTIL,
        String(now() + DISMISS_DAYS * DAY_MS),
      );
      setState({ dismissed: true });
    },

    // Cierre de sesión: baja en el servidor (necesita la sesión vigente, sin
    // bloquear el cierre) y baja local para que el dispositivo no siga
    // recibiendo mensajes de una cuenta que ya salió.
    async deactivate({ timeoutMs = DEACTIVATE_TIMEOUT_MS } = {}) {
      try {
        const stored = store.get(PUSH_STORAGE_KEY.ENDPOINT);
        let timer;

        await Promise.race([
          forgetServerSide(stored),
          new Promise((resolve) => {
            timer = setTimeout(resolve, timeoutMs);
          }),
        ]);
        clearTimeout(timer);
      } catch {
        // Nunca debe impedir cerrar la sesión.
      }

      await instance.releaseLocal();
    },

    // Quita solo la suscripción del navegador (sin sesión no hay API).
    async releaseLocal() {
      store.remove(PUSH_STORAGE_KEY.ENDPOINT);

      try {
        if (!win?.navigator?.serviceWorker) return;

        // No se usa `ready`: sin service worker registrado (desarrollo) no se
        // resuelve nunca y dejaría colgado el cierre de sesión.
        const registration =
          await win.navigator.serviceWorker.getRegistration();
        const subscription = await registration?.pushManager.getSubscription();

        await subscription?.unsubscribe();
      } catch {
        // Sin service worker no hay nada que liberar.
      }

      const status = getInitialPushStatus(win, vapidPublicKey);

      setState({
        status: status === PUSH_STATUS.CHECKING ? PUSH_STATUS.INACTIVE : status,
      });
    },

    // El navegador rotó la suscripción mientras la app estaba abierta.
    listen() {
      if (listening) return () => {};

      listening = true;

      const stop = onServiceWorkerMessage(win, (message) => {
        if (message.type === PUSH_MESSAGE.PUSH_SUBSCRIPTION_CHANGED) {
          void instance.reconcile();
        }
      });

      return () => {
        stop();
        listening = false;
      };
    },
  };

  return instance;
}

const browserWindow = typeof window === 'undefined' ? undefined : window;

export const pushStore = createPushStore({
  win: browserWindow,
  storage: browserWindow?.localStorage,
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() || '',
});
