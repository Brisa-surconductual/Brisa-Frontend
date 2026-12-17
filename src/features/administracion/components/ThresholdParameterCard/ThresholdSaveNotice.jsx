import { RefreshCw } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { SAVE_NOTICE, noticeText } from '../../utils/thresholdSettingsMessages.js';
import { CohortNotice } from '../CohortNotice/index.js';

/*
 * Resultado del último guardado de un parámetro. El mensaje del
 * backend se muestra tal cual; la aclaración propia va aparte. Si el
 * valor vigente es incierto, la única acción es «Recargar»: nunca se
 * reintenta la escritura.
 */
export function ThresholdSaveNotice({ feedback, onReload, reloadDisabled }) {
  const definition = feedback ? SAVE_NOTICE[feedback.result] : null;
  if (!definition) return null;

  const isProblem = definition.tone === 'danger' || definition.tone === 'warning';

  return (
    <CohortNotice
      tone={definition.tone}
      icon={definition.icon}
      title={definition.title}
      role={isProblem ? 'alert' : 'status'}
      action={
        feedback.needsReload ? (
          <Button variant="secondary" size="small" onClick={onReload} disabled={reloadDisabled}>
            <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
            Recargar
          </Button>
        ) : null
      }
    >
      <span>{noticeText(definition, feedback.message)}</span>
      {definition.note && <span className="mt-[var(--space-1)] block">{definition.note}</span>}
    </CohortNotice>
  );
}
