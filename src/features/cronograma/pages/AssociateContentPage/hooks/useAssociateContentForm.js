import { useRef, useState } from 'react';

import {
  hasAssociateContentFormErrors,
  validateAssociateContentForm,
} from '../utils/associateContentFormValidation.js';

export function useAssociateContentForm({ onValidSubmit } = {}) {
  const [form, setForm] = useState({
    contentId: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pending = useRef(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({ ...currentForm, [name]: value }));

    setErrors((currentErrors) => {
      if (!currentErrors[name]) return currentErrors;

      const nextErrors = { ...currentErrors };
      delete nextErrors[name];
      return nextErrors;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending.current) return;

    const validationErrors = validateAssociateContentForm(form);

    if (hasAssociateContentFormErrors(validationErrors)) {
      setErrors(validationErrors);
      const field = event.currentTarget?.elements?.namedItem(
        Object.keys(validationErrors)[0],
      );
      field?.focus();
      return;
    }

    setErrors({});

    pending.current = true;
    setIsSubmitting(true);
    try {
      await onValidSubmit?.({
        contentId: form.contentId,
      });
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  }

  /**
   * Tras asociar, el contenido deja de estar disponible.
   * Se limpia para permitir una nueva asociación sobre la misma unidad temporal seleccionada en la URL.
   */
  function clearAssociationForm() {
    setForm({ contentId: '' });
  }

  return {
    form,
    errors,
    isSubmitting,
    handleChange,
    handleSubmit,
    clearAssociationForm,
  };
}
