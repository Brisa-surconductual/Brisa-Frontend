import { RefreshCw } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { DIARY_NOTICE, diaryNoticeText } from '../../utils/participantDiaryMessages.js';
import { CohortNotice } from '../CohortNotice/index.js';

/*
 * Aviso de un estado sin datos de la consulta del diario (RF-48, RF-52).
 * «Reintentar» solo aparece si el error lo permite y siempre es una
 * acción del usuario: no hay reintentos automáticos.
 */
export function DiaryQueryNotice({ error, onRetry, disabled = false }) {
  const notice = error ? DIARY_NOTICE[error.status] : null;

  if (!notice) return null;

  return (
    <CohortNotice
      tone={notice.tone}
      icon={notice.icon}
      title={notice.title}
      role="alert"
      action={
        error.canRetry && onRetry ? (
          <Button variant="secondary" onClick={onRetry} disabled={disabled}>
            <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
            Reintentar
          </Button>
        ) : null
      }
    >
      {diaryNoticeText(error.status, error.message)}
    </CohortNotice>
  );
}
