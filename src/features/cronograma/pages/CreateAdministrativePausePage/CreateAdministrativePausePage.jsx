import { AdministrativePauseForm } from '@/features/cronograma/components/AdministrativePauseForm/index.js';
import { BackButton } from '@/features/cronograma/components/BackButton/index.js';
import { SchedulePageHeader } from '@/features/cronograma/components/SchedulePageHeader/index.js';

import { useCreateAdministrativePausePage } from './hooks/useCreateAdministrativePausePage.js';

export function CreateAdministrativePausePage() {
  const {
    form,
    errors,
    formError,
    successMessage,
    assignedSchedule,
    startDateRange,
    handleChange,
    handleSubmit,
    handleRetrySchedule,
    handleBack,
  } = useCreateAdministrativePausePage();

  return (
    <div className="mx-auto flex w-full max-w-[800px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]">
      <BackButton onClick={handleBack}>
        Volver al historial de pausas
      </BackButton>

      <SchedulePageHeader
        eyebrow="Pausas administrativas"
        title="Registrar pausa administrativa"
        description="Registra un periodo de pausa para un participante del cronograma."
      />

      <AdministrativePauseForm
        form={form}
        errors={errors}
        formError={formError}
        successMessage={successMessage}
        // Tras registrar, el envío queda bloqueado mientras se redirige.
        submitDisabled={Boolean(successMessage)}
        assignedSchedule={assignedSchedule}
        startDateRange={startDateRange}
        onRetrySchedule={handleRetrySchedule}
        onChange={handleChange}
        onSubmit={handleSubmit}
        onCancel={handleBack}
      />
    </div>
  );
}
