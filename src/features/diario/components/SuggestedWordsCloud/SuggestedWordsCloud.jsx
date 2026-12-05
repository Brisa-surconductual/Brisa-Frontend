import { useSuggestedWordsCloud } from '../../hooks/useSuggestedWordsCloud.js';
import { SuggestedWordsSheet } from '../SuggestedWordsSheet/index.js';

// RF-49: anfitrión de la nube; solo existe con la sesión de un estudiante.
export function SuggestedWordsCloud({
  origenInicial,
  pausada = false,
  toqueExento,
  onSesionVencida,
}) {
  const nube = useSuggestedWordsCloud({
    origenInicial,
    pausada,
    onSesionVencida,
  });

  if (!nube.sugerencia) return null;

  return (
    <SuggestedWordsSheet
      key={nube.sugerencia.idSugerencia}
      sugerencia={nube.sugerencia}
      ocupada={nube.ocupada}
      toqueExento={toqueExento}
      onAceptar={nube.aceptar}
      onIgnorar={nube.ignorar}
    />
  );
}
