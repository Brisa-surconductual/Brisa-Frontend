// Cuerpo de POST /notificaciones/suscripciones a partir de una
// PushSubscription. `endpoint_anterior` solo se envía al renovar.
export function toRegisterBody(subscription, previousEndpoint = null) {
  const { endpoint, keys } = subscription.toJSON();
  const body = { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };

  if (previousEndpoint && previousEndpoint !== endpoint) {
    body.endpoint_anterior = previousEndpoint;
  }

  return body;
}
