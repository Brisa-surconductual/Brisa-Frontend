// La hoja no es modal: el toque fuera y Escape se atienden a mano.

// `exento` es el selector de lo que se puede tocar sin ignorar (el SOS).
export function esToqueFuera(hoja, destino, exento) {
  if (!hoja || hoja.contains(destino)) return false;

  return !(exento && destino?.closest?.(exento));
}

export function escucharCierre({ documento, hoja, exento, cerrar }) {
  const alTocar = (evento) => {
    if (esToqueFuera(hoja, evento.target, exento)) cerrar();
  };
  const alTeclear = (evento) => {
    if (evento.key === 'Escape') cerrar();
  };

  // En captura: así no recibe el mismo clic que hizo aparecer la hoja.
  documento.addEventListener('click', alTocar, true);
  documento.addEventListener('keydown', alTeclear);

  return () => {
    documento.removeEventListener('click', alTocar, true);
    documento.removeEventListener('keydown', alTeclear);
  };
}

// Al cerrar, el foco vuelve a donde estaba solo si quedó huérfano: si el
// estudiante ya tocó otro control, no se le quita.
export function devolverFoco({ documento, hoja, origen }) {
  const activo = documento.activeElement;
  const huerfano =
    !activo || activo === documento.body || Boolean(hoja?.contains(activo));

  if (huerfano && origen?.isConnected) origen.focus();
}
