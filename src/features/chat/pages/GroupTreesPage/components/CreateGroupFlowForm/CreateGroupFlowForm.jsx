import { CheckCircle2, Plus } from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { SelectField } from '@/shared/components/ui/SelectField/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { BorradorExistenteNotice } from '../../../../components/BorradorExistenteNotice/index.js';
import { ChatAdminNotice } from '../../../../components/ChatAdminNotice/index.js';
import { describirUnidad } from '../../../../services/unidadesAdmin.js';
import { NOMBRE_FLUJO_MAX } from '../../../../types/estadoFlujo.js';

/*
 * Crea un flujo grupal en borrador (RF-25). Pide la unidad temporal y el
 * nombre: la modalidad GRUPAL la fija el frontend y el backend asigna la
 * siguiente versión de la unidad. Si la unidad ya tiene un borrador, el
 * formulario se deshabilita y se ofrece abrirlo (un borrador por unidad).
 */
export function CreateGroupFlowForm({
  unidades = [],
  unidadesError = '',
  idUnidad = '',
  unidadError = '',
  borrador = null,
  onChangeUnidad,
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

      <SelectField
        id="flujo-unidad"
        label="Unidad temporal"
        placeholder={
          unidades === null ? 'Consultando unidades...' : 'Todas las unidades'
        }
        value={idUnidad}
        disabled={saving}
        options={(unidades ?? []).map((unidad) => ({
          value: unidad.id,
          label: describirUnidad(unidad),
        }))}
        error={
          unidadError ||
          (unidadesError &&
            `No se pudieron consultar las unidades. ${unidadesError}`)
        }
        hint="El flujo nuevo pertenece a esta unidad y el listado muestra solo los suyos."
        onChange={(event) => onChangeUnidad(event.target.value)}
      />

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
