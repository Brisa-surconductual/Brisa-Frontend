import { useState } from 'react';
import { Plus } from 'lucide-react';

import { ApiErrorMessage } from '@/shared/components/ui/ApiErrorMessage/index.js';
import { Button } from '@/shared/components/ui/Button/index.js';
import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';

import { NotificationMessageCard } from '../../components/NotificationMessageCard/index.js';
import { NotificationMessageForm } from '../../components/NotificationMessageForm/index.js';
import { NotificationSettingsPanel } from '../../components/NotificationSettingsPanel/index.js';
import { NotificationTraceabilityPanel } from '../../components/NotificationTraceabilityPanel/index.js';
import { RestrictedTermsEditor } from '../../components/RestrictedTermsEditor/index.js';
import {
  MESSAGE_STATE,
  MESSAGE_TYPES,
  PAGE_SIZE,
} from '../../types/notificationMessages.js';
import { nextTab } from '../../services/notificationSettings.js';

import { useMessageBank } from './hooks/useMessageBank.js';
import { useNotificationSettings } from './hooks/useNotificationSettings.js';
import { useRestrictedTerms } from './hooks/useRestrictedTerms.js';

const TABS = Object.freeze([
  { id: 'mensajes', label: 'Mensajes' },
  { id: 'terminos', label: 'Términos restringidos' },
  { id: 'envio', label: 'Horarios y límites' },
  { id: 'trazabilidad', label: 'Trazabilidad' },
]);

const STATE_OPTIONS = Object.freeze([
  { value: MESSAGE_STATE.ACTIVE, label: 'Activos' },
  { value: MESSAGE_STATE.INACTIVE, label: 'Inactivos' },
]);

const MUTED = 'm-0 text-[var(--text-secondary)]';

/*
 * Notificaciones: banco de mensajes y términos restringidos (RF-138),
 * reglas de envío (RF-137) y trazabilidad de envíos (RF-165). Las reglas
 * las aplica el backend (M07).
 */
export function NotificationContentPage() {
  const [tab, setTab] = useState(TABS[0].id);
  const bank = useMessageBank();
  const terms = useRestrictedTerms();
  const settings = useNotificationSettings();

  const onTabKeyDown = (event) => {
    const next = nextTab(
      TABS.map(({ id }) => id),
      tab,
      event.key,
    );

    if (!next) return;
    event.preventDefault();
    setTab(next);
    document.getElementById(`pestana-${next}`)?.focus();
  };

  // Lo que se corrige desde la lista de afectados sale de esa lista.
  const saveMessage = async (values) => {
    const id = bank.form?.message?.id;

    if (await bank.save(values)) terms.dismiss(id);
  };

  const deactivateMessage = async () => {
    const id = bank.pendingDeactivation?.id;

    if (await bank.confirmDeactivation()) terms.dismiss(id);
  };

  const editAffected = (message) => {
    setTab(TABS[0].id);
    bank.edit(message);
  };

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-[var(--space-5)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)]">
      <header className="flex flex-col gap-[var(--space-2)]">
        <h1 className="m-0 text-[length:var(--font-size-2xl)] font-extrabold text-[var(--text-primary)]">
          Notificaciones
        </h1>
        <p className={MUTED}>
          Mensajes que se envían a los estudiantes, palabras que no pueden
          aparecer en ellos, cuándo pueden enviarse y qué pasó con los envíos.
        </p>
      </header>

      <div role="tablist" className="flex flex-wrap gap-[var(--space-2)]">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`pestana-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={onTabKeyDown}
            className={`min-h-[44px] cursor-pointer rounded-[var(--radius-md)] border px-[var(--space-4)] font-bold ${
              tab === id
                ? 'border-[var(--brand-500)] bg-[var(--brand-500)] text-[var(--button-primary-text)]'
                : 'border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <section
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`pestana-${tab}`}
        className="flex flex-col gap-[var(--space-4)]"
      >
        {tab === 'mensajes' && (
          <MessagesPanel bank={bank} onSave={saveMessage} />
        )}
        {tab === 'terminos' && (
          <TermsPanel terms={terms} bank={bank} onEdit={editAffected} />
        )}
        {tab === 'envio' && (
          <NotificationSettingsPanel
            settings={settings.settings}
            isLoading={settings.isLoading}
            loadError={settings.loadError}
            savingTypes={settings.savingTypes}
            errors={settings.errors}
            notice={settings.notice}
            onSave={settings.save}
            onRetry={settings.retry}
          />
        )}
        {tab === 'trazabilidad' && <NotificationTraceabilityPanel />}
      </section>

      <ConfirmationDialog
        open={Boolean(bank.pendingDeactivation)}
        title="Desactivar mensaje"
        description="El mensaje dejará de usarse en las notificaciones. Puedes volver a activarlo cuando quieras."
        confirmText="Desactivar"
        onConfirm={deactivateMessage}
        onCancel={bank.cancelDeactivation}
      />
    </div>
  );
}

function MessagesPanel({ bank, onSave }) {
  const pages = Math.max(1, Math.ceil(bank.total / PAGE_SIZE));
  const page = Math.floor(bank.offset / PAGE_SIZE) + 1;

  return (
    <>
      <div className="flex flex-wrap items-end gap-[var(--space-3)]">
        <SelectField
          id="filtro-tipo"
          label="Tipo"
          placeholder="Todos"
          options={MESSAGE_TYPES}
          value={bank.filters.type}
          onChange={(event) => bank.setFilter('type', event.target.value)}
          className="min-w-[200px]"
        />
        <SelectField
          id="filtro-estado"
          label="Estado"
          placeholder="Todos"
          options={STATE_OPTIONS}
          value={bank.filters.state}
          onChange={(event) => bank.setFilter('state', event.target.value)}
          className="min-w-[160px]"
        />
        <Button className="ml-auto" onClick={bank.create}>
          <Plus size={16} aria-hidden="true" />
          Nuevo mensaje
        </Button>
      </div>

      {bank.notice && (
        <p role="status" className={MUTED}>
          {bank.notice}
        </p>
      )}

      {bank.form && (
        <NotificationMessageForm
          key={bank.form.message?.id ?? 'nuevo'}
          initialValues={bank.form.message ?? undefined}
          saving={bank.saving}
          error={bank.formError}
          onSubmit={onSave}
          onCancel={bank.closeForm}
        />
      )}

      {bank.isLoading && (
        <p role="status" className={MUTED}>
          Cargando mensajes...
        </p>
      )}

      {!bank.isLoading && bank.loadError && (
        <ApiErrorMessage error={bank.loadError} onRetry={bank.retry} />
      )}

      {!bank.isLoading && !bank.loadError && bank.items.length === 0 && (
        <p className={MUTED}>No hay mensajes con estos filtros.</p>
      )}

      {/* Se conserva la lista al recargar: no se pierde el foco ni el lugar. */}
      {bank.items.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-[var(--space-3)] p-0">
          {bank.items.map((message) => (
            <NotificationMessageCard
              key={message.id}
              message={message}
              busy={bank.busyId === message.id}
              error={
                bank.actionError?.id === message.id
                  ? bank.actionError.error
                  : null
              }
              onEdit={() => bank.edit(message)}
              onActivate={() => bank.activate(message)}
              onDeactivate={() => bank.askDeactivation(message)}
            />
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav
          aria-label="Páginas de mensajes"
          className="flex items-center justify-end gap-[var(--space-3)]"
        >
          <Button
            variant="secondary"
            disabled={page === 1 || bank.isLoading}
            onClick={() => bank.goTo(bank.offset - PAGE_SIZE)}
          >
            Anterior
          </Button>
          <span className={MUTED}>{`Página ${page} de ${pages}`}</span>
          <Button
            variant="secondary"
            disabled={page === pages || bank.isLoading}
            onClick={() => bank.goTo(bank.offset + PAGE_SIZE)}
          >
            Siguiente
          </Button>
        </nav>
      )}
    </>
  );
}

function TermsPanel({ terms, bank, onEdit }) {
  if (terms.isLoading) {
    return (
      <p role="status" className={MUTED}>
        Cargando términos...
      </p>
    );
  }

  if (terms.loadError) {
    return <ApiErrorMessage error={terms.loadError} onRetry={terms.retry} />;
  }

  return (
    <RestrictedTermsEditor
      value={terms.value}
      saving={terms.saving}
      error={terms.error}
      affected={terms.affected}
      onChange={terms.onChange}
      onSave={terms.save}
      busyId={bank.busyId}
      actionError={bank.actionError}
      onEdit={onEdit}
      onDeactivate={bank.askDeactivation}
    />
  );
}
