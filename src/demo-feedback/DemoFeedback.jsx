import { useEffect, useId, useRef } from 'react';

import { CircleCheck, MessageSquareText, X } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';

import { FEEDBACK_LIMITS } from './feedbackValidation.js';
import { useDemoFeedback } from './useDemoFeedback.js';

// TEMPORAL: feedback de los demos con el equipo de psicología. No es parte
// del producto final; solo se monta con VITE_DEMO_FEEDBACK=true.
export const isDemoFeedbackEnabled =
  import.meta.env.VITE_DEMO_FEEDBACK === 'true';

const SCORES = Array.from({ length: FEEDBACK_LIMITS.maxScore }, (_, i) => i + 1);

const labelClass =
  'text-[13px] font-bold text-[var(--text-primary)]';
const errorClass =
  'm-0 text-[11px] font-semibold text-[var(--danger-text)]';

export function DemoFeedback() {
  const fb = useDemoFeedback();
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (fb.open && !dialog.open) dialog.showModal();
    if (!fb.open && dialog.open) dialog.close();
  }, [fb.open]);

  function handleCancel(event) {
    event.preventDefault();
    fb.closeForm();
  }

  function handleBackdrop(event) {
    if (event.target === dialogRef.current) fb.closeForm();
  }

  return (
    <>
      <button
        type="button"
        onClick={fb.openForm}
        className="fixed top-1/2 right-0 z-[90] flex -translate-y-1/2 items-center gap-[var(--space-1)] rounded-l-[var(--radius-md)] bg-[var(--brand-500)] px-[var(--space-2)] py-[var(--space-3)] text-[12px] font-bold text-[var(--button-primary-text)] shadow-[var(--shadow-md)] [writing-mode:vertical-rl] hover:bg-[var(--brand-600)]"
      >
        <MessageSquareText size={16} strokeWidth={1.8} aria-hidden="true" />
        Feedback
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={handleCancel}
        onClick={handleBackdrop}
        className="m-auto w-[min(calc(100%-32px),440px)] border-0 bg-transparent p-0 text-[var(--text-primary)] backdrop:bg-[rgb(22_21_16/68%)]"
      >
        <form
          noValidate
          onSubmit={fb.submit}
          className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-2xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)] shadow-[var(--shadow-lg)]"
        >
          <header className="flex items-start justify-between gap-[var(--space-3)]">
            <div>
              <h2 id={titleId} className="m-0 text-[17px] font-extrabold">
                Feedback del demo
              </h2>
              <p className="mt-[var(--space-1)] mb-0 text-[12px] text-[var(--text-secondary)]">
                {fb.modulo} ·{' '}
                <span className="font-[var(--font-mono)]">{fb.pathname}</span>
              </p>
            </div>
            <Button
              variant="ghost"
              size="small"
              aria-label="Cerrar"
              onClick={fb.closeForm}
            >
              <X size={18} strokeWidth={1.8} aria-hidden="true" />
            </Button>
          </header>

          <fieldset className="m-0 flex flex-col gap-[var(--space-2)] border-0 p-0">
            <legend className={labelClass}>
              Satisfacción (1 = muy baja, 10 = muy alta)
            </legend>
            <div className="grid grid-cols-5 gap-[var(--space-2)]">
              {SCORES.map((score) => {
                const active = fb.form.satisfaccion === score;
                return (
                  <button
                    key={score}
                    type="button"
                    aria-pressed={active}
                    onClick={() => fb.setField('satisfaccion', score)}
                    className={`min-h-[40px] rounded-[var(--radius-md)] border-[1.5px] text-[14px] font-bold ${
                      active
                        ? 'border-[var(--brand-500)] bg-[var(--brand-500)] text-[var(--button-primary-text)]'
                        : 'border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
            {fb.errors.satisfaccion && (
              <p className={errorClass} role="alert">
                {fb.errors.satisfaccion}
              </p>
            )}
          </fieldset>

          <SelectField
            id="demo-feedback-accion"
            label="Acción o proceso evaluado"
            options={fb.acciones.map((a) => ({ value: a, label: a }))}
            value={fb.form.accion}
            onChange={(e) => fb.setField('accion', e.target.value)}
            error={fb.errors.accion}
          />

          <div className="flex flex-col gap-[6px]">
            <label htmlFor="demo-feedback-comentario" className={labelClass}>
              Comentario
            </label>
            <textarea
              id="demo-feedback-comentario"
              rows={4}
              maxLength={FEEDBACK_LIMITS.maxComment}
              value={fb.form.comentario}
              onChange={(e) => fb.setField('comentario', e.target.value)}
              placeholder="Usabilidad, textos, reglas de negocio..."
              className="w-full resize-y rounded-[var(--radius-md)] border-[1.5px] border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-3)] text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-400)] focus:outline-none"
            />
            {fb.errors.comentario && (
              <p className={errorClass} role="alert">
                {fb.errors.comentario}
              </p>
            )}
          </div>

          {fb.submitError && (
            <p className={errorClass} role="alert">
              {fb.submitError}
            </p>
          )}

          <Button
            type="submit"
            fullWidth
            loading={fb.sending}
            loadingText="Enviando..."
          >
            Enviar feedback
          </Button>
        </form>
      </dialog>

      {fb.toast && (
        <div
          role="status"
          className="fixed inset-x-[var(--space-4)] bottom-[calc(var(--space-4)+env(safe-area-inset-bottom))] z-[100] mx-auto flex max-w-[420px] items-center gap-[var(--space-3)] rounded-[var(--radius-lg)] border border-[var(--success-border)] bg-[var(--success-bg)] p-[var(--space-4)] text-[14px] font-semibold text-[var(--success-text)] shadow-[var(--shadow-lg)]"
        >
          <CircleCheck size={20} strokeWidth={1.8} aria-hidden="true" />
          Gracias, tu feedback quedó registrado.
        </div>
      )}
    </>
  );
}
