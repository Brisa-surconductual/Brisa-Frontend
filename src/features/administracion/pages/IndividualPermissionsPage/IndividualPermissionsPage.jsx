import { ArrowLeft, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { ACCESS_MODE } from '../../types/accessMode.js';

import { GrantPermissionForm } from './components/GrantPermissionForm.jsx';
import { PermissionList } from './components/PermissionList.jsx';
import { useIndividualPermissionsPage } from './hooks/useIndividualPermissionsPage.js';

const SETTINGS_PATH = '/app/administrativo?tab=AJUSTES';

// RF-04: gestión de permisos de acceso individual (solo COORDINADOR_PSI).
export function IndividualPermissionsPage() {
  const page = useIndividualPermissionsPage();
  const { list } = page;

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-[var(--space-6)] p-[var(--space-4)] md:p-[var(--space-7)]">
      <header className="flex flex-col gap-[var(--space-2)]">
        <Link
          to={SETTINGS_PATH}
          className="inline-flex min-h-[44px] items-center gap-[var(--space-2)] self-start text-[length:var(--font-size-sm)] font-bold text-[var(--brand-700)]"
        >
          <ArrowLeft size={18} strokeWidth={1.7} aria-hidden="true" />
          Ajustes
        </Link>
        <h1 className="m-0 text-[length:var(--font-size-2xl)] font-extrabold text-[var(--text-primary)]">
          Permisos individuales
        </h1>
      </header>

      {page.mode === ACCESS_MODE.OPEN && (
        <p
          role="note"
          className="m-0 flex items-start gap-[var(--space-2)] rounded-[var(--radius-lg)] border border-[var(--info-border)] bg-[var(--info-bg)] p-[var(--space-4)] text-[length:var(--font-size-sm)] text-[var(--info-text)]"
        >
          <Info
            size={20}
            strokeWidth={1.7}
            className="shrink-0"
            aria-hidden="true"
          />
          El acceso está abierto: los permisos que otorgues se aplicarán al
          activar el acceso por permiso.
        </p>
      )}

      <form
        noValidate
        onSubmit={page.search}
        className="flex flex-col gap-[var(--space-3)] sm:flex-row sm:items-end"
      >
        <TextField
          id="permiso-codigo"
          label="Código de participante"
          placeholder="P-1A2B3C4D"
          autoComplete="off"
          className="flex-1"
          value={page.codeDraft}
          error={page.codeError}
          onChange={(event) => page.changeCode(event.target.value)}
        />
        <Button type="submit">Consultar</Button>
      </form>

      {page.notice && (
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--text-primary)]"
        >
          {page.notice}
        </p>
      )}

      {list.status === 'loading' && (
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
        >
          Consultando permisos…
        </p>
      )}

      {list.status === 'unknown' && (
        <p
          role="alert"
          className="m-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]"
        >
          El participante no existe.
        </p>
      )}

      {list.status === 'error' && (
        <ApiErrorMessage error={list.error} onRetry={page.retry} />
      )}

      {list.status === 'ready' && (
        <>
          <PermissionList
            permissions={list.permissions}
            discarded={list.discarded}
            busy={page.busy}
            onRevoke={page.requestRevoke}
          />
          <GrantPermissionForm
            beneficiaries={page.beneficiaries}
            beneficiariesError={page.beneficiariesError}
            form={page.form}
            errors={page.formErrors}
            message={page.formMessage}
            minEndDate={page.minEndDate}
            busy={page.busy}
            onChange={page.changeForm}
            onSubmit={page.grant}
          />
        </>
      )}

      <ConfirmationDialog
        open={Boolean(page.revoking)}
        title="¿Revocar este permiso?"
        description={`${page.revoking?.beneficiaryEmail ?? 'Esta persona'} perderá este permiso sobre el participante.`}
        confirmText="Revocar"
        onConfirm={page.confirmRevoke}
        onCancel={page.cancelRevoke}
      />
    </div>
  );
}
