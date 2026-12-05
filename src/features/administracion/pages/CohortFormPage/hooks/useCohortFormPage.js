import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  createCohort,
  getCohort,
  getCohortSourceMode,
  listSchedules,
  updateCohort,
} from '../../../data/cohortSource.js';
import {
  describeCohortDuration,
  validateCohortDuration,
} from '../../../services/cohortScheduleDuration.js';
import {
  getScheduleUnavailableReason,
  partitionSchedules,
  validateCohortForm,
  validateCohortSchedule,
} from '../../../services/cohortValidation.js';
import { COHORT_SOURCE_MODE } from '../../../types/cohortSourceMode.js';
import {
  INITIAL_COHORT_FORM,
  changesCalendar,
  firstInvalidField,
  normalizeCohortForm,
  toCohortForm,
} from '../../../utils/cohortFormState.js';

export const COHORT_LIST_PATH = '/app/administrativo/cohortes';

export const COHORT_FORM_MODE = Object.freeze({ CREATE: 'create', EDIT: 'edit' });

export const COHORT_FORM_LOAD_ERROR =
  'No pudimos cargar la información del formulario. Intenta nuevamente.';
export const COHORT_SAVE_ERROR =
  'No se pudieron aplicar los cambios. Intenta nuevamente.';

/*
 * Rechazos del backend que corresponden a un campo: su mensaje (con los
 * nombres concretos) se muestra junto a ese campo. Se decide por `codigo`.
 */
const FIELD_BY_ERROR_CODE = Object.freeze({
  CRONOGRAMA_NO_ENCONTRADO: 'scheduleId',
  CRONOGRAMA_NO_ACTIVO: 'scheduleId',
  CRONOGRAMA_BASE_NO_ASIGNABLE: 'scheduleId',
  CRONOGRAMA_YA_ASIGNADO_A_COHORTE: 'scheduleId',
  FECHAS_COHORTE_NO_COINCIDEN_CRONOGRAMA: 'endDate',
  FECHA_INICIO_COHORTE_NO_EDITABLE: 'startDate',
});

const DEFAULT_SOURCE = Object.freeze({
  getMode: getCohortSourceMode,
  getCohort,
  listSchedules,
  create: createCohort,
  update: updateCohort,
});

/*
 * Creación y edición de cohortes (RF-124). Carga el catálogo de
 * cronogramas y, al editar, la cohorte; valida con las reglas puras
 * de E1, del cronograma (activo, libre y que no sea el base) y de la
 * duración de su plantilla; evita envíos dobles y vuelve al listado
 * con un aviso. Sin integración no consulta ni guarda nada.
 *
 * Cronograma por cohorte: `isBase`, `cohort` y el rango de la
 * plantilla llegan en cada cronograma del catálogo. Las validaciones
 * de aquí son previas; la del backend sigue mandando.
 *
 * PENDIENTE de especificación: si alguna transición o estado impide
 * editar una cohorte. Hoy se permite editar en cualquier estado.
 */
export function useCohortFormPage({
  mode = COHORT_FORM_MODE.CREATE,
  cohortId = null,
  source = DEFAULT_SOURCE,
} = {}) {
  const navigate = useNavigate();
  const isEdit = mode === COHORT_FORM_MODE.EDIT;

  const [sourceMode] = useState(() => source.getMode());
  const isIntegrationPending = sourceMode === COHORT_SOURCE_MODE.PENDING_INTEGRATION;

  const [form, setForm] = useState(INITIAL_COHORT_FORM);
  const [schedules, setSchedules] = useState([]);
  const [replacedSchedule, setReplacedSchedule] = useState(null);
  const [currentStatus, setCurrentStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(!isIntegrationPending);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  // Valores con los que se abrió la edición: la duración solo se revisa
  // si cambian las fechas o el cronograma (como en el backend).
  const loadedForm = useRef(null);

  useEffect(() => {
    if (isIntegrationPending) return undefined;

    let active = true;

    async function load() {
      setIsLoading(true);
      setLoadError('');
      setNotFound(false);

      try {
        const [catalog, cohort] = await Promise.all([
          source.listSchedules(),
          isEdit ? source.getCohort(cohortId) : null,
        ]);
        if (!active) return;

        const available = Array.isArray(catalog) ? catalog : [];
        setSchedules(available);

        if (isEdit && !cohort) {
          setNotFound(true);
          return;
        }

        if (isEdit) {
          // Un cronograma que ya no se puede elegir (inactivo, base o de
          // otra cohorte) no puede seguir asociado al guardar.
          const values = toCohortForm(cohort);
          loadedForm.current = values;
          setCurrentStatus(cohort.status ?? null);
          const stillSelectable = partitionSchedules(available, cohortId).selectable.some(
            ({ id }) => id === values.scheduleId,
          );
          const current = available.find(({ id }) => id === values.scheduleId);

          setReplacedSchedule(
            values.scheduleId && !stillSelectable
              ? {
                  name: current?.name ?? 'sin nombre disponible',
                  reason: current
                    ? getScheduleUnavailableReason(current, cohortId) ?? 'Ya no está activo.'
                    : 'Ya no está disponible.',
                }
              : null,
          );
          setForm(stillSelectable ? values : { ...values, scheduleId: '' });
        }
      } catch {
        if (active) setLoadError(COHORT_FORM_LOAD_ERROR);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [attempt, cohortId, isEdit, isIntegrationPending, source]);

  const { selectable, unavailable } = partitionSchedules(schedules, cohortId);
  const selectedSchedule = selectable.find(({ id }) => id === form.scheduleId) ?? null;

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!current[name]) return current;

      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const scheduleErrors = validateCohortSchedule(form.scheduleId, schedules, cohortId);
    const formErrors = validateCohortForm(form);
    const checksDuration =
      !formErrors.startDate &&
      !formErrors.endDate &&
      !scheduleErrors.scheduleId &&
      (!isEdit || changesCalendar(loadedForm.current, form));
    const validationErrors = {
      ...formErrors,
      ...scheduleErrors,
      ...(checksDuration ? validateCohortDuration(form, selectedSchedule) : {}),
    };
    const firstInvalid = firstInvalidField(validationErrors);

    if (firstInvalid) {
      setErrors(validationErrors);
      event.currentTarget?.elements?.namedItem(firstInvalid)?.focus();
      return;
    }

    pending.current = true;
    setErrors({});
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const values = normalizeCohortForm(form);
      const saved = isEdit
        ? await source.update(cohortId, values)
        : await source.create(values);

      if (!saved) {
        setNotFound(true);
        return;
      }

      navigate(COHORT_LIST_PATH, {
        state: { cohortNotice: { action: mode, name: saved.name } },
      });
    } catch (error) {
      const field = Object.hasOwn(FIELD_BY_ERROR_CODE, error?.codigo ?? '')
        ? FIELD_BY_ERROR_CODE[error.codigo]
        : null;

      if (field && error.mensaje) {
        setErrors({ [field]: error.mensaje });
        // El catálogo cambió (otra cohorte tomó el cronograma): se refresca
        // sin tocar lo que el usuario ya escribió.
        if (field === 'scheduleId') {
          source.listSchedules().then(
            (catalog) => setSchedules(Array.isArray(catalog) ? catalog : []),
            () => {},
          );
        }
      } else {
        setSubmitError(error?.mensaje || COHORT_SAVE_ERROR);
      }
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  }

  // Cancelar vuelve al listado sin guardar nada.
  function handleCancel() {
    navigate(COHORT_LIST_PATH);
  }

  return {
    isEdit,
    form,
    errors,
    scheduleOptions: selectable.map(({ id, name }) => ({ value: id, label: name })),
    hasActiveSchedules: selectable.length > 0,
    unavailableSchedules: unavailable,
    scheduleDuration: describeCohortDuration(form, selectedSchedule),
    replacedSchedule,
    currentStatus,
    isLoading,
    loadError,
    notFound,
    isSubmitting,
    submitError,
    isDemo: sourceMode === COHORT_SOURCE_MODE.DEMO,
    isIntegrationPending,
    handleChange,
    handleSubmit,
    handleCancel,
    retry: () => setAttempt((value) => value + 1),
  };
}
