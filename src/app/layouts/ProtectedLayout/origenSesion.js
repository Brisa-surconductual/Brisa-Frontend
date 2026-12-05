import { useEffect } from 'react';

import { useAuth } from '@/app/providers/index.js';

// RF-49: distingue un inicio de sesión de una sesión rehidratada. Si en este
// documento hubo una pantalla sin sesión, la siguiente entrada es LOGIN; si
// no (recarga, o PWA abierta con la cookie vigente), es REAPERTURA. Solo un
// booleano en memoria: nada en el almacenamiento del navegador.
let vioSinSesion = false;

export function observarSesion({ isLoading, isAuthenticated }) {
  if (!isLoading && !isAuthenticated) vioSinSesion = true;
}

export const leerOrigenSesion = () => (vioSinSesion ? 'LOGIN' : 'REAPERTURA');

export function consumirOrigenSesion() {
  vioSinSesion = false;
}

export function ObservadorOrigenSesion() {
  const { isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    observarSesion({ isLoading, isAuthenticated });
  }, [isLoading, isAuthenticated]);

  return null;
}
