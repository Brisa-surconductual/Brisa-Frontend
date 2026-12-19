import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import {
  LoadingRegion,
  SkeletonCard,
} from '@/shared/components/ui/Skeleton/index.js';

import { StreakCard } from '../../../components/StreakCard/index.js';
import { toStreakErrorDisplay } from '../../../services/streak.js';
import { STREAK_LOAD_STATUS as L } from '../../../types/streak.js';

/*
 * RF-59: carga, error y tarjeta de la racha. Tiene su propia región de
 * carga y su propio reintento: no depende de la consulta de frecuencia.
 */
export function StreakSection({ streak }) {
  const { load, view } = streak;
  const hasError = load.status !== L.LOADING && load.status !== L.READY;

  return (
    <LoadingRegion
      loading={streak.isLoading}
      label="Cargando tu racha"
      skeleton={<SkeletonCard height={180} />}
    >
      {hasError && (
        <ApiErrorMessage error={toStreakErrorDisplay(load.error)} onRetry={streak.reload} />
      )}

      {load.status === L.READY && view && <StreakCard view={view} />}
    </LoadingRegion>
  );
}
