import {
  AlertTriangle,
  ClockAlert,
  FlaskConical,
  Hourglass,
  Info,
  Lock,
  MoonStar,
  SearchX,
  ShieldAlert,
  UserMinus,
  UsersRound,
  Waves,
} from 'lucide-react';

import {
  AGGREGATE_VIEW_STATUS,
  AGGREGATION_STATE,
  PROGRESS_LEVEL,
} from '../../types/behavioralAggregate.js';
import { ADHERENCE_FORMAT } from '../../utils/formatAdherence.js';
import { formatAuditTimestamp } from '../../utils/formatAuditTimestamp.js';
import { AggregateMetric } from '../AggregateMetric/index.js';
import { AggregateViewNotice } from '../AggregateViewNotice/AggregateViewNotice.jsx';
import { CohortNotice } from '../CohortNotice/index.js';
import { StaleDataNotice } from '../StaleDataNotice/index.js';

/*
 * Vista agregada conductual de una cohorte (RF-132, datos de M-05
 * conforme a RF-78 v1.3). Solo presenta lo que recibe y en el orden que
 * pide la usabilidad de RF-132: primero las alertas pendientes, después
 * participación y adherencia, y la distribución por nivel de progreso.
 *
 * No suma las alertas ni calcula porcentajes de la distribución. La
 * adherencia llega en escala 0–100 (RF-67) y solo se le da formato de
 * porcentaje. Los participantes sin participación son el valor del
 * backend, presentado aparte de la distribución por nivel. Nunca muestra
 * datos de un participante ni enlaza a fichas individuales.
 */

// Textos de RF-132 cuando la fuente no envía `mensaje`.
const DEFAULT_TEXT = Object.freeze({
  pendingTitle: 'Indicadores aún no consolidados',
  unavailableTitle: 'Vista agregada no disponible',
  errorTitle: 'Vista agregada no disponible',
  ERROR: 'No pudimos cargar la vista agregada de la cohorte. Intenta nuevamente.',
  NOT_CONSOLIDATED:
    'La cohorte todavía no cuenta con indicadores consolidados. La vista se mostrará cuando el módulo de seguimiento complete su primer ciclo de consolidación.',
  UNAVAILABLE:
    'El módulo de seguimiento no está disponible en este momento y no hay una vista anterior para mostrar.',
  SUPPRESSED:
    'El módulo de seguimiento no entrega los indicadores agregados de esta cohorte para proteger la privacidad de sus participantes.',
});

const LEVEL_LABEL = Object.freeze({
  [PROGRESS_LEVEL.INITIAL]: 'Inicial',
  [PROGRESS_LEVEL.IN_PROGRESS]: 'En avance',
  [PROGRESS_LEVEL.ADVANCED]: 'Avanzado',
  [PROGRESS_LEVEL.COMPLETED]: 'Completado',
});

const COUNT_FORMAT = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
});
const hasPending = (value) => Number.isInteger(value) && value > 0;

function GroupTitle({ children }) {
  return (
    <h3 className="m-0 text-[length:var(--font-size-md)] font-bold text-[var(--text-primary)]">
      {children}
    </h3>
  );
}

function ProgressDistribution({ distribution }) {
  if (distribution?.length === 0) {
    return (
      <CohortNotice
        tone="neutral"
        icon={Info}
        title="Sin niveles calculados"
        role="note"
      >
        Ningún participante tiene todavía un nivel de progreso calculado por
        el módulo de seguimiento.
      </CohortNotice>
    );
  }

  if (!distribution) {
    return (
      <CohortNotice
        tone="neutral"
        icon={Info}
        title="Distribución no disponible"
        role="note"
      >
        La distribución por nivel de progreso no llegó en un formato válido. No
        se muestra de forma parcial.
      </CohortNotice>
    );
  }

  return (
    <dl className="m-0 grid grid-cols-2 gap-[var(--space-3)] sm:grid-cols-4">
      {distribution.map(({ level, users }) => (
        <AggregateMetric
          key={level}
          label={LEVEL_LABEL[level]}
          value={users}
          format={COUNT_FORMAT}
        />
      ))}
    </dl>
  );
}

function StaleNotice({ lastAvailableAt }) {
  if (lastAvailableAt) {
    return (
      <StaleDataNotice
        moduleLabel="seguimiento"
        lastAvailableAt={lastAvailableAt}
      />
    );
  }

  return (
    <CohortNotice
      tone="warning"
      icon={ClockAlert}
      title="Datos desactualizados"
      role="status"
    >
      El módulo de seguimiento no está disponible. Se muestra la última vista
      agregada que entregó, sin fecha informada.
    </CohortNotice>
  );
}

function AggregateData({ data, aggregationState }) {
  return (
    <>
      {aggregationState === AGGREGATION_STATE.UPDATE_ERROR && (
        <CohortNotice
          tone="warning"
          icon={AlertTriangle}
          title="Última actualización incompleta"
          role="note"
        >
          El módulo de seguimiento informa que la última actualización de la
          vista no se completó. Se muestran los valores que entregó.
        </CohortNotice>
      )}

      {aggregationState === AGGREGATION_STATE.PENDING && (
        <CohortNotice
          tone="neutral"
          icon={Hourglass}
          title="Actualización pendiente"
          role="note"
        >
          El módulo de seguimiento tiene una actualización pendiente. Se
          muestran los valores que entregó.
        </CohortNotice>
      )}

      <div className="flex flex-col gap-[var(--space-2)]">
        <GroupTitle>Alertas pendientes</GroupTitle>
        <dl className="m-0 grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
          <AggregateMetric
            label="Alertas de inactividad"
            icon={MoonStar}
            value={data.pendingInactivityAlerts}
            format={COUNT_FORMAT}
            emphasis={hasPending(data.pendingInactivityAlerts)}
          />
          <AggregateMetric
            label="Alertas de craving elevado"
            icon={Waves}
            value={data.pendingCravingAlerts}
            format={COUNT_FORMAT}
            emphasis={hasPending(data.pendingCravingAlerts)}
          />
        </dl>
      </div>

      <div className="flex flex-col gap-[var(--space-2)]">
        <GroupTitle>Participación y adherencia</GroupTitle>
        <dl className="m-0 grid grid-cols-1 gap-[var(--space-3)] sm:grid-cols-2">
          <AggregateMetric
            label="Participantes activos"
            icon={UsersRound}
            value={data.activeUsers}
            format={COUNT_FORMAT}
          />
          <AggregateMetric
            label="Participantes sin participación"
            icon={UserMinus}
            value={data.noParticipationUsers}
            format={COUNT_FORMAT}
            description="Incluidos entre los participantes activos; no se cuentan en ningún nivel de progreso."
          />
          <AggregateMetric
            label="Adherencia promedio"
            value={data.averageAdherence}
            format={ADHERENCE_FORMAT}
            description="Promedio de la cohorte, en escala de 0 a 100 %."
          />
        </dl>
      </div>

      <div className="flex flex-col gap-[var(--space-2)]">
        <GroupTitle>Distribución por nivel de progreso</GroupTitle>
        <ProgressDistribution distribution={data.progressDistribution} />
      </div>

      <p className="m-0 inline-flex items-start gap-[var(--space-2)] text-[length:var(--font-size-xs)] leading-[var(--line-height-normal)] text-[var(--text-muted)]">
        <Lock
          size={14}
          strokeWidth={2}
          className="mt-[2px] shrink-0"
          aria-hidden="true"
        />
        <span>
          Datos agregados de la cohorte: no identifican a ningún participante.{' '}
          {data.updatedAt ? (
            <>
              Actualizado el{' '}
              <time dateTime={data.updatedAt} className="font-bold">
                {formatAuditTimestamp(data.updatedAt)}
              </time>{' '}
              (hora de Colombia).
            </>
          ) : (
            'Fecha de actualización no disponible.'
          )}
        </span>
      </p>
    </>
  );
}

export function BehavioralAggregateView({ view, onRetry }) {
  const status = view?.status;

  switch (status) {
    case AGGREGATE_VIEW_STATUS.READY:
      return (
        <AggregateData
          data={view.data}
          aggregationState={view.aggregationState}
        />
      );

    // Última copia válida: nunca se presenta como vigente.
    case AGGREGATE_VIEW_STATUS.STALE:
      return (
        <>
          <StaleNotice lastAvailableAt={view.lastAvailableAt} />
          <AggregateData data={view.data} />
        </>
      );

    case AGGREGATE_VIEW_STATUS.NO_FILTER_RESULTS:
      return (
        <CohortNotice
          tone="neutral"
          icon={SearchX}
          title="Sin resultados para los filtros"
          role="status"
        >
          {view.message ??
            'No se encontraron datos agregados para la combinación de filtros seleccionada.'}
        </CohortNotice>
      );

    case AGGREGATE_VIEW_STATUS.FILTER_ERROR:
      return (
        <CohortNotice
          tone="warning"
          icon={AlertTriangle}
          title="Filtro no válido"
          role="alert"
        >
          {view.message ??
            'El servidor no pudo aplicar los filtros seleccionados.'}
        </CohortNotice>
      );

    case AGGREGATE_VIEW_STATUS.FORBIDDEN:
      return (
        <CohortNotice
          tone="danger"
          icon={ShieldAlert}
          title="Acceso no permitido"
          role="alert"
        >
          {view.message ??
            'No tiene permisos para consultar la vista agregada de la cohorte.'}
        </CohortNotice>
      );

    case AGGREGATE_VIEW_STATUS.DEMO_UNAVAILABLE:
      return (
        <CohortNotice
          tone="warning"
          icon={FlaskConical}
          title="No disponible en la demostración"
          role="note"
        >
          Las cohortes de la demostración son ficticias. La vista agregada
          conductual solo funciona con cohortes reales: aquí no se consulta
          ningún indicador ni se muestran datos ficticios.
        </CohortNotice>
      );

    default:
      return <AggregateViewNotice view={view} copy={DEFAULT_TEXT} onRetry={onRetry} />;
  }
}
