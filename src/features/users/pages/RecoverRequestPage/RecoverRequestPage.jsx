import { ShieldCheck } from 'lucide-react';
import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';

import { AuthCardShell } from '../../components/AuthCardShell/index.js';
import { RegistrationHeader } from '../../components/RegistrationHeader/index.js';

import { RecoverRequestForm } from './components/RecoverRequestForm.jsx';
import { useRecoverRequestPage } from './hooks/useRecoverRequestPage.js';

export function RecoverRequestPage() {
  const {
    form,
    errors,
    submitError,
    isSubmitting,
    captcha,
    handleChange,
    handleSubmit,
    goBack,
  } = useRecoverRequestPage();

  return (
    <AuthCardShell>
      <RegistrationHeader
        onBack={goBack}
        eyebrow="Recuperar contraseña"
        title="Recupera tu acceso"
        description="Ingresa tu correo para solicitar la recuperación de tu contraseña."
      />

      <ApiErrorMessage error={submitError} />

      <RecoverRequestForm
        form={form}
        errors={errors}
        isSubmitting={isSubmitting}
        captcha={captcha}
        onChange={handleChange}
        onSubmit={handleSubmit}
      />

      <p className="m-0 flex items-start justify-center gap-[var(--space-2)] text-center text-[length:var(--font-size-xs)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
        <ShieldCheck size={15} strokeWidth={1.8} className="mt-[1px] shrink-0 text-[var(--brand-600)]" aria-hidden="true" />
        Por seguridad, no confirmamos si el correo existe en el sistema.
      </p>
    </AuthCardShell>
  );
}
