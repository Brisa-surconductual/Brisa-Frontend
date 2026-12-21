import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarRange,
  BookOpen,
  CircleCheck,
  FileStack,
  ListOrdered,
  MessagesSquare,
  Pencil,
  Plus,
  SearchX,
  Trash2,
} from 'lucide-react';

import { Button } from '@/shared/components/ui/Button/index.js';
import { ConfirmationDialog } from '@/shared/components/ui/ConfirmationDialog/index.js';
import {updateUnitTemporal} from '../../api/unidadTemporal/updateUnitTemporal';
import { actualizarHistoriaUnidad } from '../../api/unidadTemporal/actualizarHistoriaUnidad.js';
import {deleteUnitTemporal} from '../../api/unidadTemporal/delelteUnitTemporal';

import { BackButton } from '@/features/cronograma/components/BackButton/index.js';
import { ContentRow } from '@/features/cronograma/components/ContentRow/index.js';
import { EditTemporalUnitDialog } from '@/features/cronograma/components/EditTemporalUnitDialog/index.js';
import { PanelNotice } from '@/features/cronograma/components/PanelNotice/index.js';
import { SchedulePageHeader } from '@/features/cronograma/components/SchedulePageHeader/index.js';
import { TemporalUnitStatusBadge } from '@/features/cronograma/components/TemporalUnitStatusBadge/index.js';
import { obtenerContenidosUnidadTemporal } from '@/features/cronograma/api/contenidoUnidadTemporal/obtenerContenidosUnidadTemporal.jsx';
import { getUnitTemporalByShulde } from '@/features/cronograma/api/unidadTemporal/getUnitTemporalByShulde.jsx';
import { getTemporalUnitStatus } from '@/features/cronograma/utils/temporalUnitStatus.js';
import { getHistoryLockedReason, getUnitHistoryPath } from '../../utils/temporalUnitHistory.js';
import { getApiErrorMessage } from '../../utils/apiErrorMessage.js';
import { SCHEDULED_CONTENT_STATUS } from '@/features/cronograma/types/contentTypes.js';

const PAGE_CLASS =
  'mx-auto flex w-full max-w-[1200px] flex-col gap-[var(--space-6)] px-[var(--space-4)] py-[var(--space-6)] md:px-[var(--space-7)] md:py-[var(--space-8)]';
const CARD_CLASS =
  'rounded-[var(--radius-xl)] border border-[var(--surface-border)] bg-[var(--surface-card)] p-[var(--space-4)] shadow-[var(--shadow-sm)] sm:p-[var(--space-5)] md:p-[var(--space-6)]';

function createEditForm(unit) {
  return {
    nombre: unit?.nombreUnidadTemporal || '',
    fecha_inicio: unit?.fechaInicio?.split('T')[0] || '',
    fecha_fin: unit?.fechaFin?.split('T')[0] || '',
    tiene_historia: unit?.tiene_historia === true,
  };
}

function getScheduledContentStatus(
  availableFrom,
  availableUntil,
) {
  const now = Date.now();
  const start = new Date(availableFrom).getTime();
  const end = new Date(availableUntil).getTime();

  if (now < start) {
    return SCHEDULED_CONTENT_STATUS.PROGRAMADO;
  }

  if (now < end) {
    return SCHEDULED_CONTENT_STATUS.ACTIVO;
  }

  return SCHEDULED_CONTENT_STATUS.COMPLETADO;
}

export function TemporalUnitDetailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { scheduleId, unitId } = useParams();
  const [formError, setFormError] = useState('');
  const [unit, setUnit] = useState(location.state?.unit ?? null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState(''); 
  const [successMessage, setSuccessMessage] = useState('');
  const [editForm, setEditForm] = useState(createEditForm(unit));

  const [associatedContents, setAssociatedContents] = useState([]);
  const [isLoadingContents, setIsLoadingContents] = useState(true);
  const [contentsError, setContentsError] = useState('');
  const [isLoadingUnit, setIsLoadingUnit] = useState(!unit);

  // Contenido recién creado y asociado desde la pantalla de recursos.
  const associatedContentName = location.state?.associatedContentName;

  useEffect(() => {
    async function loadAssociatedContents() {
      setIsLoadingContents(true);
      setContentsError('');

      try {
        const data = await obtenerContenidosUnidadTemporal({
          scheduleId,
          temporalUnitId: unitId,
        });

        setAssociatedContents(data.contenidos ?? []);
      } catch {
        setContentsError(
          'No fue posible cargar los contenidos asociados a esta unidad.',
        );
      } finally {
        setIsLoadingContents(false);
      }
    }

    if (scheduleId && unitId) {
      void  loadAssociatedContents();
    }
  }, [scheduleId, unitId]);

  // Sin la unidad en el state (enlace directo o regreso tras crear un
  // contenido) se consulta entre las del cronograma.
  useEffect(() => {
    if (unit || !scheduleId || !unitId) return undefined;

    let cancelled = false;

    getUnitTemporalByShulde(scheduleId)
      .then(({ data }) => {
        const found = data.find((item) => item.idUnidadTemporal === unitId);
        if (cancelled || !found) return;
        setUnit({ ...found, status: getTemporalUnitStatus(found) });
        setEditForm(createEditForm(found));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingUnit(false);
      });

    return () => {
      cancelled = true;
    };
  }, [unit, scheduleId, unitId]);

  function handleBack() {
    navigate(
      `/app/administrativo/cronograma/${encodeURIComponent(scheduleId)}/panel`,
    );
  }

  function handleAssociateContent() {
    navigate(
      `/app/administrativo/cronograma/${encodeURIComponent(scheduleId)}/unidades/${encodeURIComponent(unitId)}/contenido`,
      {
        state: { unit },
      },
    );
  }

  // Las features no se importan entre sí: el flujo se abre por su ruta.
  function handleOpenFlow() {
    navigate(
      `/app/administrativo/chat/grupal?unidad=${encodeURIComponent(unitId)}`,
    );
  }

  function handleWriteHistory() {
    if (unit?.tiene_historia === true) navigate(getUnitHistoryPath(scheduleId, unitId));
  }

  function handleEditChange(e) {
    const { name, value, type, checked } = e.target;
    if (name === 'tiene_historia' && getHistoryLockedReason(unit)) return;
    setEditForm({ ...editForm, [name]: type === 'checkbox' ? checked : value });
    if (formError) setFormError('');
  }

  async function handleUpdateSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;
    const original = createEditForm(unit);
    const historyChanged = typeof editForm.tiene_historia === 'boolean' && editForm.tiene_historia !== original.tiene_historia;
    const historyLockedReason = getHistoryLockedReason(unit);
    if (historyChanged && historyLockedReason) {
      setFormError(historyLockedReason);
      return;
    }
    setIsSubmitting(true);
    setFormError('');

    const payload = {
      idUnidadTemporal: unit.idUnidadTemporal,
    };

    if (editForm.nombre) payload.nombre = editForm.nombre;
    if (editForm.fecha_inicio) payload.fecha_inicio = editForm.fecha_inicio;
    if (editForm.fecha_fin) payload.fecha_fin = editForm.fecha_fin;

    const detailsChanged = ['nombre', 'fecha_inicio', 'fecha_fin'].some(
      (field) => payload[field] !== undefined && payload[field] !== original[field],
    );

    try {
      let response;
      if (historyChanged && !detailsChanged) {
        response = await actualizarHistoriaUnidad(unit.idUnidadTemporal, editForm.tiene_historia);
      } else {
        if (historyChanged) payload.tiene_historia = editForm.tiene_historia;
        response = await updateUnitTemporal(payload);
      }
      if (historyChanged && response?.tiene_historia !== editForm.tiene_historia) {
        throw new Error('No fue posible confirmar la marca de historia. Vuelve a consultar la unidad.');
      }
      
      setUnit({
        ...unit,
        nombreUnidadTemporal: editForm.nombre || unit.nombreUnidadTemporal,
        fechaInicio: editForm.fecha_inicio || unit.fechaInicio,
        fechaFin: editForm.fecha_fin || unit.fechaFin,
        ...(historyChanged ? { tiene_historia: response.tiene_historia } : {}),
      });
      
      setIsEditModalOpen(false);
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'No fue posible actualizar la unidad.'));
      // Solo el estado HTTP: el error de axios incluye el
      // payload y la cabecera CSRF.
      console.error(
        'Error al actualizar la unidad. Estado HTTP:',
        error?.response?.status ?? 'sin respuesta',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleDeleteClick() {
    setIsDeleteDialogOpen(true);
  }

  async function handleConfirmDelete() {
    setActionError(''); // Limpiamos errores previos
    
    try {
      await deleteUnitTemporal(unit.idUnidadTemporal);
      
      setIsDeleteDialogOpen(false);
      setSuccessMessage('Unidad Temporal eliminada correctamente.');
      setTimeout(() => {
        handleBack();
      }, 1500);
    } catch (error) {
      // Solo el estado HTTP: el error de axios incluye el
      // payload y la cabecera CSRF.
      console.error(
        'Error al eliminar la unidad. Estado HTTP:',
        error?.response?.status ?? 'sin respuesta',
      );
      
      const data = error.response?.data;
      let mensajeDelBack = 'No fue posible eliminar la unidad temporal.';
      
      if (data?.message) {
        mensajeDelBack = Array.isArray(data.message) ? data.message[0] : data.message;
      } else if (error.message && !error.isAxiosError && !error.response) {
        // El `message` de axios es técnico y en inglés: se usa el respaldo.
        mensajeDelBack = error.message;
      }
      
      setIsDeleteDialogOpen(false);
      
      setActionError(mensajeDelBack);
    }
  }

  // Tras eliminar, la unidad ya no existe: sus acciones quedan
  // deshabilitadas mientras se regresa al panel.
  const isDeleted = Boolean(successMessage);
  const historyLockedReason = getHistoryLockedReason(unit);

  if (!unit && isLoadingUnit) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <p
          role="status"
          className="m-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]"
        >
          Cargando la unidad temporal...
        </p>
      </div>
    );
  }

  if (!unit) {
    return (
      <div className={PAGE_CLASS}>
        <PanelNotice
          tone="neutral"
          icon={SearchX}
          title="Unidad no disponible"
          role="status"
          action={
            <Button
              variant="secondary"
              onClick={() => navigate('/app/administrativo/cronograma')}
            >
              Volver a cronogramas
            </Button>
          }
        >
          Unidad no encontrada o datos perdidos.
        </PanelNotice>
      </div>
    );
  }

  return (
    <div className={PAGE_CLASS}>
      <BackButton onClick={handleBack}>
        Volver al panel del cronograma
      </BackButton>

      <div className={CARD_CLASS}>
        <SchedulePageHeader
          eyebrow="Unidad temporal"
          title={unit.nombreUnidadTemporal}
          badge={
            unit.status ? (
              <TemporalUnitStatusBadge status={unit.status} />
            ) : null
          }
          actions={
            <>
              <Button
                variant="secondary"
                disabled={isDeleted}
                onClick={() => {
                  setFormError('');
                  setEditForm(createEditForm(unit));
                  setIsEditModalOpen(true);
                }}
              >
                <Pencil size={18} strokeWidth={1.8} aria-hidden="true" />
                Editar
              </Button>
              <Button
                variant="secondary"
                disabled={isDeleted}
                onClick={handleDeleteClick}
              >
                {/* Peso visual secundario; el color y el ícono indican riesgo. */}
                <span className="inline-flex items-center gap-[var(--space-2)] text-[var(--danger-text)]">
                  <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
                  Eliminar
                </span>
              </Button>
            </>
          }
        >
          <dl className="m-0 mt-[var(--space-2)] flex flex-wrap gap-x-[var(--space-6)] gap-y-[var(--space-2)] text-[length:var(--font-size-sm)]">
            <div className="flex items-center gap-[var(--space-2)]">
              <dt className="inline-flex items-center gap-[var(--space-2)] text-[var(--text-muted)]">
                <ListOrdered size={16} strokeWidth={1.8} aria-hidden="true" />
                Orden
              </dt>
              <dd className="m-0 font-semibold text-[var(--text-primary)] tabular-nums">
                {unit.orden ?? '-'}
              </dd>
            </div>

            <div className="flex items-center gap-[var(--space-2)]">
              <dt className="inline-flex items-center gap-[var(--space-2)] text-[var(--text-muted)]">
                <CalendarRange size={16} strokeWidth={1.8} aria-hidden="true" />
                Vigencia
              </dt>
              <dd className="m-0 font-semibold text-[var(--text-primary)] tabular-nums">
                {unit.fechaInicio?.split('T')[0]} al {unit.fechaFin?.split('T')[0]}
              </dd>
            </div>

            <div className="flex items-center gap-[var(--space-2)]">
              <dt className="inline-flex items-center gap-[var(--space-2)] text-[var(--text-muted)]">
                <FileStack size={16} strokeWidth={1.8} aria-hidden="true" />
                Contenidos
              </dt>
              <dd className="m-0 font-semibold text-[var(--text-primary)] tabular-nums">
                {isLoadingContents
                  ? '…'
                  : contentsError
                    ? '—'
                    : associatedContents.length}
              </dd>
            </div>
          </dl>
        </SchedulePageHeader>
      </div>

      <section aria-labelledby="historia-unidad-titulo" className={`${CARD_CLASS} flex flex-col gap-[var(--space-4)] sm:flex-row sm:items-start sm:justify-between`}>
        <div className="min-w-0">
          <h2 id="historia-unidad-titulo" className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]">Historia de la unidad</h2>
          <p className="mt-[var(--space-1)] mb-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">
            {unit.tiene_historia === true ? 'Esta unidad está marcada para tener historia. El capítulo aparecerá al publicarse.' : 'Esta unidad no está marcada para tener historia.'}
          </p>
          {historyLockedReason && <p role="status" className="mt-[var(--space-2)] mb-0 text-[length:var(--font-size-sm)] text-[var(--text-secondary)]">{historyLockedReason}</p>}
        </div>
        {unit.tiene_historia === true && (
          <Button variant="secondary" onClick={handleWriteHistory} disabled={isDeleted} className="shrink-0">
            <BookOpen size={18} strokeWidth={1.8} aria-hidden="true" />
            Escribir historia
          </Button>
        )}
      </section>

      {actionError && (
        <PanelNotice
          tone="danger"
          icon={AlertTriangle}
          title="No se pudo eliminar la unidad"
          role="alert"
        >
          {actionError}
        </PanelNotice>
      )}

      {associatedContentName !== undefined && !successMessage && (
        <PanelNotice tone="success" icon={CircleCheck} role="status">
          {associatedContentName
            ? `El contenido «${associatedContentName}» quedó asociado a esta unidad.`
            : 'El contenido quedó asociado a esta unidad.'}
        </PanelNotice>
      )}

      {successMessage && (
        <PanelNotice tone="success" icon={CircleCheck} role="status">
          {successMessage} Regresando al panel...
        </PanelNotice>
      )}

      <section
        aria-labelledby="contenidos-asociados-titulo"
        aria-busy={isLoadingContents}
        className={`${CARD_CLASS} flex flex-col gap-[var(--space-5)]`}
      >
        <div className="flex flex-col gap-[var(--space-4)] sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2
              id="contenidos-asociados-titulo"
              className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
            >
              Contenidos asociados
            </h2>
            <p className="mt-[var(--space-1)] mb-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
              Contenidos que hacen parte de esta unidad.
            </p>
          </div>

          <Button
            onClick={handleAssociateContent}
            disabled={isDeleted}
            className="shrink-0"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            Asociar contenido
          </Button>
        </div>

        {contentsError ? (
          <PanelNotice
            tone="danger"
            icon={AlertTriangle}
            title="Contenidos no disponibles"
            role="alert"
          >
            {contentsError}
          </PanelNotice>
        ) : isLoadingContents ? (
          <>
            <p role="status" className="sr-only">
              Cargando contenidos asociados...
            </p>
            <div className="flex flex-col gap-[var(--space-2)]" aria-hidden="true">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className="h-[64px] animate-pulse rounded-[var(--radius-lg)] border border-[var(--surface-border)] bg-[var(--surface-hover)] motion-reduce:animate-none"
                />
              ))}
            </div>
          </>
        ) : associatedContents.length > 0 ? (
          <ul className="m-0 grid list-none gap-[var(--space-2)] p-0">
            {associatedContents.map((content) => (
              <li key={content.idContenidoCronograma}>
                <ContentRow
                  order={content.ordenContenido}
                  title={content.nombreContenido}
                  contentType={content.tipo}
                  status={getScheduledContentStatus(
                    content.fechaInicioDisponibilidad,
                    content.fechaFinDisponibilidad,
                  )}
                />
              </li>
            ))}
          </ul>
        ) : (
          <PanelNotice
            tone="neutral"
            icon={FileStack}
            title="Sin contenidos asociados"
            role="status"
          >
            Aún no hay contenidos asociados a esta unidad temporal.
          </PanelNotice>
        )}
      </section>

      <section
        aria-labelledby="flujo-unidad-titulo"
        className={`${CARD_CLASS} flex flex-col gap-[var(--space-4)] sm:flex-row sm:items-start sm:justify-between`}
      >
        <div className="min-w-0">
          <h2
            id="flujo-unidad-titulo"
            className="m-0 text-[length:var(--font-size-lg)] font-extrabold text-[var(--text-primary)]"
          >
            Flujo de conversación
          </h2>
          <p className="mt-[var(--space-1)] mb-0 text-[length:var(--font-size-sm)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
            Crea, edita y publica la conversación del chat de esta unidad. El
            cronograma solo se puede activar si todas sus unidades tienen un
            flujo publicado.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={handleOpenFlow}
          disabled={isDeleted}
          className="shrink-0"
        >
          <MessagesSquare size={18} strokeWidth={1.8} aria-hidden="true" />
          Abrir flujo
        </Button>
      </section>

      <EditTemporalUnitDialog
        open={isEditModalOpen}
        form={editForm}
        error={formError}
        isSubmitting={isSubmitting}
        historyLockedReason={historyLockedReason}
        onChange={handleEditChange}
        onSubmit={handleUpdateSubmit}
        onClose={() => setIsEditModalOpen(false)}
      />

      <ConfirmationDialog
        open={isDeleteDialogOpen}
        title="Eliminar unidad temporal"
        description={`¿Estás seguro de eliminar la unidad "${unit.nombreUnidadTemporal}"? Esta acción requiere confirmación y podría afectar los contenidos asociados.`}
        confirmText="Sí, eliminar"
        cancelText="Cancelar"
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteDialogOpen(false)}
      />
    </div>
  );
}
