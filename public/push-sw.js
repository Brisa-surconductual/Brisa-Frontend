/* Eventos de notificaciones push de Brisa (M07).
 *
 * El service worker generado por vite-plugin-pwa lo importa con
 * importScripts (vite.config.js). Es un script clásico: sin imports ni
 * sintaxis de módulo. Los textos de los mensajes vienen del banco aprobado
 * por psicología; aquí solo se muestran.
 *
 * Mensajes hacia la app (deben coincidir con
 * src/features/notifications/types/pushMessages.js).
 */
'use strict';

// Rutas de la app (src/app/router/AppRouter.jsx). GAMIFICACION aún no tiene
// pantalla propia y cae en el inicio; PARTICIPANTES es del equipo (RF-172).
var DESTINATION_PATHS = {
  CHAT: '/app/estudiante/chat',
  DIARIO: '/app/estudiante/diario/nueva',
  GAMIFICACION: '/app/estudiante',
  PARTICIPANTES: '/app/administrativo/cohortes',
};
var DEFAULT_PATH = '/app/estudiante';
// RF-170: emisor e imágenes fijos, sin importar el tipo de mensaje.
var SENDER_NAME = 'Brisa';
var FALLBACK_BODY = 'Tienes un mensaje nuevo en Brisa.';
var ICON = '/pwa-192x192-v2.png';
var BADGE = '/badge-96.png';

function text(value) {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

// Un JSON roto o vacío nunca debe impedir mostrar la notificación.
function readPayload(event) {
  try {
    var data = event.data ? event.data.json() : null;
    return data && typeof data === 'object' ? data : {};
  } catch (error) {
    return {};
  }
}

// El identificador viaja en la URL para que RF-98/RF-99 puedan vincular la
// apertura con la notificación.
function destinationUrl(destination, notificationId) {
  var path = DESTINATION_PATHS[destination] || DEFAULT_PATH;

  return notificationId
    ? path + '?notificacion=' + encodeURIComponent(notificationId)
    : path;
}

function windowClients() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
}

function broadcast(message) {
  return windowClients().then(function (clients) {
    clients.forEach(function (client) {
      client.postMessage(message);
    });

    return clients;
  });
}

// userVisibleOnly: cada push DEBE mostrar una notificación visible.
self.addEventListener('push', function (event) {
  var payload = readPayload(event);
  var id = text(payload.id_notificacion);
  var options = {
    body: text(payload.cuerpo) || FALLBACK_BODY,
    icon: ICON,
    badge: BADGE,
    lang: 'es',
    data: {
      id_notificacion: id,
      destino: text(payload.destino),
    },
  };

  // Con el mismo tag, una notificación repetida reemplaza a la anterior.
  if (id) options.tag = id;

  event.waitUntil(
    self.registration.showNotification(SENDER_NAME, options),
  );
});

self.addEventListener('notificationclick', function (event) {
  var data = event.notification.data || {};
  var url = destinationUrl(data.destino, data.id_notificacion);

  event.notification.close();

  event.waitUntil(
    windowClients().then(function (clients) {
      var open = clients.find(function (client) {
        return 'focus' in client;
      });

      if (!open) return self.clients.openWindow(url);

      return open.focus().then(function () {
        open.postMessage({ type: 'NOTIFICATION_OPEN', url: url });
      });
    }),
  );
});

// El descarte se registrará en el servidor con RF-98: el service worker no
// puede leer el token CSRF. Por ahora solo se avisa a las ventanas abiertas.
self.addEventListener('notificationclose', function (event) {
  var data = event.notification.data || {};

  event.waitUntil(
    broadcast({
      type: 'NOTIFICATION_DISMISSED',
      id_notificacion: data.id_notificacion || null,
    }),
  );
});

// El navegador rotó o invalidó la suscripción: se vuelve a crear con las
// mismas opciones y la app la sincroniza con el servidor al abrirse.
self.addEventListener('pushsubscriptionchange', function (event) {
  var previous = event.oldSubscription || null;

  event.waitUntil(
    Promise.resolve(event.newSubscription || null)
      .then(function (current) {
        if (current || !previous || !previous.options) return current;

        return self.registration.pushManager
          .subscribe(previous.options)
          .catch(function () {
            return null;
          });
      })
      .then(function (current) {
        return broadcast({
          type: 'PUSH_SUBSCRIPTION_CHANGED',
          endpointAnterior: previous ? previous.endpoint : null,
          endpointNuevo: current ? current.endpoint : null,
        });
      }),
  );
});
