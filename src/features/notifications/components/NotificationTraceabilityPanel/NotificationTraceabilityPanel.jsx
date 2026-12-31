import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';
import { getCurrentDateInBogota } from '@/shared/utils/dateUtils.js';

import { useNotificationTraceability } from '../../hooks/useNotificationTraceability.js';

const MUTED = 'm-0 text-[var(--text-secondary)]';
const CARD =
  'rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)]';

// Totales de envíos (RF-165). El hook vive aquí: solo consulta (y deja
// registro en la bitácora) si alguien abre la pestaña.
export function NotificationTraceabilityPanel() {
  const { form, rangeError, report, isLoading, error, setDate, submit, retry } =
    useNotificationTraceability();
  const today = getCurrentDateInBogota();
  const dateField = (field, label) => (
    <TextField
      id={`trazabilidad-${field}`}
      label={label}
      type="date"
      max={today}
      value={form[field]}
      onChange={(event) => setDate(field, event.target.value)}
      className="min-w-[140px] flex-1"
    />
  );

  return (
    <>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-wrap items-end gap-[var(--space-3)]"
      >
        {dateField('from', 'Desde')}
        {dateField('to', 'Hasta')}
        <Button type="submit" loading={isLoading} loadingText="Consultando...">
          Consultar
        </Button>
      </form>

      {rangeError && (
        <p role="alert" className="m-0 text-[var(--danger-text)]">
          {rangeError}
        </p>
      )}

      {isLoading && (
        <p role="status" className={MUTED}>
          Cargando totales...
        </p>
      )}

      {!isLoading && error && <ApiErrorMessage error={error} onRetry={retry} />}

      {!isLoading && report && <Report report={report} />}
    </>
  );
}

const readable = (date) => date.split('-').reverse().join('/');

function Report({ report }) {
  const { period, total, states, causes, types } = report;

  return (
    <>
      <div className={CARD}>
        <p className={MUTED}>
          {`Del ${readable(period.from)} al ${readable(period.to)}, hora de Colombia.`}
        </p>
        <p className="m-0 text-[length:var(--font-size-2xl)] font-extrabold text-[var(--text-primary)]">
          {`Total: ${total}`}
        </p>
        {total === 0 && (
          <p role="status" className={MUTED}>
            No hay notificaciones registradas en este periodo.
          </p>
        )}
      </div>

      <Totals title="Por estado" rows={states} />
      {causes.length > 0 && <Totals title="Por causa" rows={causes} />}
      {types.length > 0 && <Totals title="Por tipo de mensaje" rows={types} />}
    </>
  );
}

function Totals({ title, rows }) {
  return (
    <div className={CARD}>
      <h2 className="m-0 mb-[var(--space-2)] text-[length:var(--font-size-sm)] font-bold text-[var(--text-primary)]">
        {title}
      </h2>
      <dl className="m-0 flex flex-col gap-[var(--space-2)]">
        {rows.map(({ code, label, count }) => (
          <div key={code} className="flex justify-between gap-[var(--space-3)]">
            <dt className="min-w-0 break-words text-[var(--text-secondary)]">
              {label}
            </dt>
            <dd className="m-0 font-bold text-[var(--text-primary)]">
              {count}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
