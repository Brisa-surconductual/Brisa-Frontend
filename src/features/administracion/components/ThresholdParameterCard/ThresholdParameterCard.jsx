import { Clock, Save, Undo2 } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';

import { JUSTIFICATION_MAX_LENGTH } from '../../types/thresholdSettings.js';
import { formatAuditTimestamp } from '../../utils/formatAuditTimestamp.js';
import { describeThresholdValue, unitLabel } from '../../utils/thresholdValueText.js';
import { THRESHOLD_EDITORS } from '../ThresholdEditors/index.js';

import { ThresholdSaveNotice } from './ThresholdSaveNotice.jsx';

const TERM_CLASS = 'text-[length:var(--font-size-xs)] font-bold tracking-[var(--letter-spacing-wide)] text-[var(--text-muted)] uppercase';

function CurrentValue({ parameter, value }) {
  const rows = describeThresholdValue(parameter, value);

  if (rows.length === 1 && rows[0].label === null) {
    return (
      <span className="text-[length:var(--font-size-lg)] font-extrabold tabular-nums text-[var(--text-primary)]">
        {rows[0].value}
      </span>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-[var(--space-4)] gap-y-[var(--space-1)] p-0 text-[length:var(--font-size-sm)]">
      {rows.map(({ key, label, value: text }) => (
        <li key={key} className="min-w-0 [overflow-wrap:anywhere]">
          <span className="text-[var(--text-secondary)]">{label}: </span>
          <span className="font-bold tabular-nums text-[var(--text-primary)]">{text}</span>
        </li>
      ))}
    </ul>
  );
}

/*
 * Un parámetro global: valor vigente (del GET), unidad, fecha de
 * actualización en hora de Colombia, editor según su forma,
 * justificación opcional y acciones. Solo «Guardar cambio» escribe.
 */
export function ThresholdParameterCard({
  item,
  saving,
  busy,
  onChangeDraft,
  onChangeJustification,
  onReset,
  onSave,
  onReload,
}) {
  const { parameter } = item;
  const Editor = THRESHOLD_EDITORS[parameter.editor];
  const idBase = `umbral-${parameter.type.toLowerCase().replaceAll('_', '-')}`;
  const titleId = `${idBase}-titulo`;
  const updated = formatAuditTimestamp(item.updatedAt);
  const locked = saving || item.blocked;
  const hasChanges = item.dirty || item.justification !== '';

  function handleSubmit(event) {
    event.preventDefault();
    onSave(parameter.type);
  }

  return (
    <article
      aria-labelledby={titleId}
      aria-busy={saving}
      className="flex min-w-0 flex-col gap-[var(--space-4)] rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] md:p-[var(--space-5)]"
    >
      <header className="flex flex-col gap-[var(--space-1)]">
        <h3 id={titleId} className="m-0 text-[length:var(--font-size-md)] font-extrabold text-[var(--text-primary)]">
          {parameter.label}
        </h3>
        <p className="m-0 font-[family-name:var(--font-mono)] text-[length:var(--font-size-xs)] [overflow-wrap:anywhere] text-[var(--text-muted)]">
          {parameter.type}
        </p>
        <p className="m-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
          {parameter.description}
        </p>
      </header>

      <dl className="m-0 grid grid-cols-1 gap-[var(--space-3)] rounded-[var(--radius-md)] bg-[var(--surface-hover)] p-[var(--space-3)] sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-[var(--space-1)] sm:col-span-2">
          <dt className={TERM_CLASS}>Valor vigente</dt>
          <dd className="m-0 min-w-0">
            <CurrentValue parameter={parameter} value={item.original} />
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <dt className={TERM_CLASS}>Unidad</dt>
          <dd className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--text-primary)]">
            {unitLabel(item.unit)}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-[var(--space-1)]">
          <dt className={TERM_CLASS}>Última actualización</dt>
          <dd className="m-0 inline-flex items-center gap-[var(--space-1)] text-[length:var(--font-size-sm)] text-[var(--text-secondary)] tabular-nums">
            <Clock size={14} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
            {updated ? (
              <time dateTime={item.updatedAt}>
                {updated}
                <span className="sr-only"> (hora de Colombia)</span>
              </time>
            ) : (
              'No disponible'
            )}
          </dd>
        </div>
      </dl>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-4)]">
        <Editor
          idBase={idBase}
          item={item}
          disabled={locked}
          onChange={(field, value) => onChangeDraft(parameter.type, field, value)}
        />

        <div className="flex flex-col gap-[6px]">
          <label htmlFor={`${idBase}-justificacion`} className="text-[13px] font-bold text-[var(--text-primary)]">
            Justificación del cambio (opcional)
          </label>
          <textarea
            id={`${idBase}-justificacion`}
            rows={2}
            maxLength={JUSTIFICATION_MAX_LENGTH}
            value={item.justification}
            disabled={locked}
            aria-invalid={Boolean(item.justificationError)}
            aria-describedby={`${idBase}-justificacion-ayuda`}
            className="min-h-[64px] w-full resize-y rounded-[var(--radius-md)] border-[1.5px] border-[var(--surface-border)] bg-[var(--surface-card)] px-[13px] py-[10px] text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-400)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--surface-hover)] disabled:text-[var(--text-muted)]"
            onChange={(event) => onChangeJustification(parameter.type, event.target.value)}
          />
          <p id={`${idBase}-justificacion-ayuda`} className="m-0 text-[11px] text-[var(--text-muted)] tabular-nums">
            {item.justification.length} de {JUSTIFICATION_MAX_LENGTH} caracteres.
          </p>
          {item.justificationError && (
            <p role="alert" className="m-0 text-[11px] font-semibold text-[var(--danger-text)]">
              {item.justificationError}
            </p>
          )}
        </div>

        <ThresholdSaveNotice
          feedback={item.feedback}
          onReload={onReload}
          reloadDisabled={busy}
        />

        <div className="flex flex-col-reverse gap-[var(--space-2)] sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={!hasChanges || saving}
            onClick={() => onReset(parameter.type)}
          >
            <Undo2 size={16} strokeWidth={1.8} aria-hidden="true" />
            Descartar cambios
          </Button>
          <Button
            type="submit"
            loading={saving}
            loadingText="Guardando..."
            disabled={!item.dirty || busy || item.blocked}
          >
            <Save size={16} strokeWidth={1.8} aria-hidden="true" />
            Guardar cambio
          </Button>
        </div>
      </form>
    </article>
  );
}
