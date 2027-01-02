import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { toApiError } from '@/shared/utils/apiError.js';

import { verificarRegistro } from '../../../api/verificacionRegistro.js';
import { useCaptcha } from '../../../hooks/useCaptcha.js';
import {useRegistration,} from '../../../hooks/useRegistration.js';
import { isDuplicatedEmail } from '../../../services/registrationErrors.js';
import { validateAccountForm, } from '../../../services/registrationValidation.js';
import { clearAccountFieldErrors, createAccountFormState, focusField, focusFirstInvalidField, hasValidationErrors,} from '../utils/accountForm.js';

export function useCreateAccountPage() {
  const navigate = useNavigate();

  const { state: locationState } = useLocation();
  const { account, saveAccount } = useRegistration();
  const submittingRef = useRef(false);

  const [form, setForm] = useState(() => ({
    ...createAccountFormState(),
    email: account?.email ?? '',
  }));

  const [errors, setErrors] = useState({});

  // Si el pase venció en la revisión, se llega aquí con el mensaje del backend.
  const [submitError, setSubmitError] = useState(
    locationState?.verificationExpired ?? '',
  );

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const captcha = useCaptcha();

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setErrors((currentErrors) =>
      clearAccountFieldErrors(
        currentErrors,
        name,
      ),
    );

    setSubmitError('');
  }

  function showValidationErrors(
    validationErrors,
  ) {
    setErrors(validationErrors);
    focusFirstInvalidField(validationErrors);
  }

  function showDuplicatedEmailError(message) {
    setErrors((currentErrors) => ({
      ...currentErrors,

      email:
        message ||
        'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.',
    }));

    focusField('email');
  }

 async function handleSubmit(event) {
  event.preventDefault();
  if (submittingRef.current || isSubmitting) return;

  const validationErrors = validateAccountForm(form);
  if (hasValidationErrors(validationErrors)) {
    showValidationErrors(validationErrors);
    return;
  }

  if (!captcha.ready) return;

  submittingRef.current = true;
  setIsSubmitting(true);
  setSubmitError('');

  try {
    const { paseRegistro } = await verificarRegistro({
      email: form.email,
      captchaToken: captcha.token,
    });
    saveAccount({ email: form.email, password: form.password, paseRegistro });
    navigate('/registro/consentimiento', { replace: true });
  } catch (error) {
    const { mensaje } = toApiError(error);
    if (isDuplicatedEmail(error)) {
      showDuplicatedEmailError(mensaje);
    } else {
      setSubmitError(
        mensaje ||
          'No pudimos verificar tu solicitud. Revisa tu conexión e intenta nuevamente.',
      );
    }
    // El token es de un solo uso: cada envío necesita otro.
    captcha.reset();
  } finally {
    submittingRef.current = false;
    setIsSubmitting(false);
  }
}

  return {
    form,
    errors,
    submitError,
    isSubmitting,
    captcha,
    handleChange,
    handleSubmit,
  };
}