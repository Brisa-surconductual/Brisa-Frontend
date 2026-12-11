import { CheckCircle2, Plus } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { BorradorExistenteNotice } from '../../../../components/BorradorExistenteNotice/index.js';
import { ChatAdminNotice } from '../../../../components/ChatAdminNotice/index.js';
import { describirUnidad } from '../../../../services/unidadesAdmin.js';
import { NOMBRE_FLUJO_MAX } from '../../../../types/estadoFlujo.js';

/*
 * Crea un flujo grupal en borrador (RF-25). La unidad temporal es la
 * que dejan los filtros de búsqueda: la modalidad GRUPAL la fija el frontend y el backend asigna la
 * siguiente versión de la unidad. Si la unidad ya tiene un borrador, el
 * formulario se deshabilita y se ofrece abrirlo (un borrador por unidad).
 */
export function CreateGroupFlowForm({
  unidad = null,
  unidadError = '',
  borrador = null,
  nombre,
  nombreError,
  creation,
  onChangeNombre,
  onSubmit,
}) {
  const saving = creation.status === 'saving';
  const bloqueado = Boolean(borrador);

  return (
    <section
      aria-labelledby="crear-flujo-titulo"
      className="flex flex-col gap-[var(--space-4)] rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-5)]"
    >
      <h2
        id="crear-flujo-titulo"
        className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
      >
        Nuevo flujo grupal
      </h2>

      <div>
        <p className="m-0 text-[length:var(--font-size-sm)] [overflow-wrap:anywhere] text-[var(--text-secondary)]">
          {unidad ? (
            <>
              Se creará en:{' '}
              <strong className="text-[var(--text-primary)]">
                {describirUnidad(unidad)}
              </strong>
            </>
          ) : (
            'Usa los filtros de arriba hasta dejar una sola unidad temporal: ahí se creará el flujo.'
          )}
        </p>
        {unidadError && (
          <p
            role="alert"
            className="mt-[var(--space-1)] mb-0 text-[length:var(--font-size-sm)] font-semibold text-[var(--danger-text)]"
          >
            {unidadError}
          </p>
        )}
      </div>

      <form
        noValidate
        className="flex flex-col gap-[var(--space-4)] md:flex-row md:items-start"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <TextField
          id="flujo-nombre"
          label="Nombre del flujo"
          className="md:flex-1"
          value={nombre}
          maxLength={NOMBRE_FLUJO_MAX}
          required
          disabled={saving || bloqueado}
          error={nombreError}
          hint="Se crea como borrador."
          onChange={(event) => onChangeNombre(event.target.value)}
        />

        <Button
          type="submit"
          size="large"
          loading={saving}
          loadingText="Creando..."
          disabled={bloqueado}
          className="md:mt-[26px]"
        >
          <Plus size={20} strokeWidth={1.8} aria-hidden="true" />
          Crear flujo
        </Button>
      </form>

      {bloqueado && (
        <BorradorExistenteNotice
          idFlujo={borrador.id}
          nombre={borrador.nombre}
        />
      )}

      {creation.status === 'success' && (
        <ChatAdminNotice tone="success" icon={CheckCircle2} role="status">
          {creation.message}
        </ChatAdminNotice>
      )}

      {creation.status === 'error' && (
        <ChatAdminNotice
          tone="danger"
          role="alert"
          title="No se pudo crear el flujo"
        >
          {creation.message}
        </ChatAdminNotice>
      )}
    </section>
  );
}
