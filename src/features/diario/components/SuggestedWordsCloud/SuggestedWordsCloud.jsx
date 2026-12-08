import { useSuggestedWordsCloud } from '../../hooks/useSuggestedWordsCloud.js';

import { SuggestedWordsSheet } from './SuggestedWordsSheet.jsx';

// RF-49: nube de palabras del portal del estudiante.
export function SuggestedWordsCloud() {
  const { sugerencia, ocupada, error, escribir, ignorar } =
    useSuggestedWordsCloud();

  if (!sugerencia) return null;

  return (
    <SuggestedWordsSheet
      key={sugerencia.idSugerencia}
      sugerencia={sugerencia}
      ocupada={ocupada}
      error={error}
      onEscribir={escribir}
      onIgnorar={ignorar}
    />
  );
}
