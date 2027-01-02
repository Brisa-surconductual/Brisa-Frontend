import { useState } from 'react';

import { getApiErrorMessage } from '../../../utils/apiErrorMessage.js';

const INITIAL_FORM = Object.freeze({
  name: '',
  startDate: '',
  endDate: '',
  tiene_historia: false,
});

// initialStartDate: día siguiente al fin de la última unidad, para
// que las unidades queden continuas (sin días libres).
// minStartDate: activación del cronograma; ninguna unidad empieza antes.
export function useCreateTemporalUnitForm({
  onValidSubmit,
  initialStartDate = '',
  minStartDate = '',
} = {}) {
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    startDate: initialStartDate,
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setErrors((currentErrors) => {
      if (!currentErrors[name]) return currentErrors;
      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });

    setSubmitError('');
  }

  // Validación propia sin depender del campo viejo "orden"
  function validateForm() {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'El nombre es obligatorio.';
    if (!form.startDate)
      newErrors.startDate = 'La fecha de inicio es obligatoria.';
    else if (minStartDate && form.startDate < minStartDate)
      newErrors.startDate = `No puede ser anterior a la activación del cronograma (${minStartDate}).`;
    if (!form.endDate) newErrors.endDate = 'La fecha de fin es obligatoria.';

    // Validar coherencia de fechas
    if (
      form.startDate &&
      form.endDate &&
      new Date(form.startDate) > new Date(form.endDate)
    ) {
      newErrors.endDate = 'La fecha final no puede ser anterior al inicio.';
    }

    return newErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    // Ejecutar validación
    const validationErrors = validateForm();

    // Si hay errores, se asignan al estado y aborta (aquí moría silenciosamente antes)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setIsSubmitting(true);

    try {
      await onValidSubmit?.(form);
    } catch (error) {
      // Texto de los errores que lanza la página o `mensaje` del backend
      // si falló la consulta previa del cronograma. Si no hay, el default.
      setSubmitError(
        getApiErrorMessage(
          error,
          'No fue posible crear la unidad temporal. Intenta nuevamente.',
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    form,
    errors,
    submitError,
    isSubmitting,
    handleChange,
    handleSubmit,
  };
}
