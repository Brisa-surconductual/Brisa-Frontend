import { EMOTIONAL_SCORE_MAX, EMOTIONAL_SCORE_MIN } from '../../types/thresholdSettings.js';

const INPUT_CLASS =
  'min-h-[44px] w-full max-w-[140px] rounded-[var(--radius-md)] border-[1.5px] bg-[var(--surface-card)] px-[13px] py-[10px] text-[14px] tabular-nums text-[var(--text-primary)] focus:border-[var(--brand-400)] focus:outline-none disabled:cursor-not-allowed disabled:bg-[var(--surface-hover)] disabled:text-[var(--text-muted)]';

/*
 * Puntaje de 0 a 100 por estado emocional. Los códigos son las claves
 * que envía el backend, en su orden: no se agregan, quitan ni renombran.
 */
export function EmotionalScoresEditor({ idBase, item, disabled, onChange }) {
  const { draft, errors } = item;
  const codes = Object.keys(draft);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[length:var(--font-size-sm)]">
        <caption className="pb-[var(--space-2)] text-left text-[length:var(--font-size-xs)] text-[var(--text-muted)]">
          Nuevos puntajes, entre {EMOTIONAL_SCORE_MIN} y {EMOTIONAL_SCORE_MAX}, por código de estado emocional.
        </caption>
        <thead>
          <tr className="border-b border-[var(--surface-border)] text-[var(--text-muted)]">
            <th scope="col" className="py-[var(--space-1)] pr-[var(--space-3)] font-semibold">Estado</th>
            <th scope="col" className="py-[var(--space-1)] font-semibold">Puntaje</th>
          </tr>
        </thead>
        <tbody>
          {codes.map((code) => {
            const inputId = `${idBase}-${code.toLowerCase()}`;
            const error = errors[code];

            return (
              <tr key={code} className="border-b border-[var(--surface-border)] align-top last:border-b-0">
                <th scope="row" className="py-[var(--space-3)] pr-[var(--space-3)] font-[family-name:var(--font-mono)] text-[length:var(--font-size-xs)] font-semibold [overflow-wrap:anywhere] text-[var(--text-primary)]">
                  <label htmlFor={inputId}>{code}</label>
                </th>
                <td className="py-[var(--space-2)]">
                  <input
                    id={inputId}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={draft[code]}
                    disabled={disabled}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    className={`${INPUT_CLASS} ${error ? 'border-[var(--danger)]' : 'border-[var(--surface-border)]'}`}
                    onChange={(event) => onChange(code, event.target.value)}
                  />
                  {error && (
                    <p id={`${inputId}-error`} role="alert" className="mt-[var(--space-1)] mb-0 text-[11px] font-semibold text-[var(--danger-text)]">
                      {error}
                    </p>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
