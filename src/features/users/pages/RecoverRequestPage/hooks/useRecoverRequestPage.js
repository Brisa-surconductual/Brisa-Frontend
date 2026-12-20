import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { solicitarRecuperacionContrasena } from '@/features/users/api/recuperacionContrasena.jsx';
import { useCaptcha } from '../../../hooks/useCaptcha.js';
import { validateRecoverRequestForm } from '@/features/users/services/authValidation.js';
import { toApiError } from '@/shared/utils/apiError.js';

import {
  clearFieldErrors,
  createRecoverRequestFormState,
  focusFirstInvalidField,
  hasValidationErrors,
} from '../utils/recoverRequestForm.js';

export function useRecoverRequestPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState(createRecoverRequestFormState);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const captcha = useCaptcha();

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setErrors((currentErrors) => clearFieldErrors(currentErrors, name));
    setSubmitError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateRecoverRequestForm(form);

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      focusFirstInvalidField(validationErrors);
      return;
    }

    if (!captcha.ready) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await solicitarRecuperacionContrasena({
        email: form.email,
        ...(captcha.token ? { captchaToken: captcha.token } : {}),
      });

      navigate('/recuperar/nueva', {
        state: { requestedEmail: form.email },
      });
    } catch (error) {
      setSubmitError(toApiError(error));
      captcha.reset();
    } finally {
      setIsSubmitting(false);
    }
  }

  function goBack() {
    navigate('/login');
  }

  return {
    form,
    errors,
    submitError,
    isSubmitting,
    captcha,
    handleChange,
    handleSubmit,
    goBack,
  };
}
