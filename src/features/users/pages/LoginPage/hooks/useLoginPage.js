import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SESSION_END_REASON } from '@/app/config/sessionConfig.js';
import { useAuth } from '@/app/providers/index.js';
import { getReturnPath } from '@/app/router/roleRoutes.js';
import { validateLoginForm } from '@/features/users/services/authValidation.js';
import { describeLoginError, normalizeLoginEmail } from '@/features/users/services/loginSecurity.js';
import { getPostLoginPath } from '@/features/users/services/registrationState.js';
import { iniciarSesion } from '../../../api/inicioSesion.jsx';
import { clearFieldErrors, createLoginFormState, focusFirstInvalidField, hasValidationErrors } from '../utils/loginForm.js';

export function useLoginPage() {
  const navigate = useNavigate();
  const { state: locationState } = useLocation();
  const {
    login,
    sessionEndReason,
    remoteLogoutUnconfirmed,
    waitForSessionEnd,
  } = useAuth();

  const wasClosedByInactivity =
    sessionEndReason === SESSION_END_REASON.INACTIVITY;

  const [form, setForm] = useState(createLoginFormState);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captcha, setCaptcha] = useState({ required: false, token: '', version: 0 });
  const [pauseDeadlines, setPauseDeadlines] = useState(() => new Map());
  const [now, setNow] = useState(() => Date.now());
  const submittingRef = useRef(false);

  const loginEmail = normalizeLoginEmail(form.email);
  const pauseUntil = pauseDeadlines.get(loginEmail) ?? 0;
  const remainingSeconds = Math.max(0, Math.ceil((pauseUntil - now) / 1000));
  const isPaused = remainingSeconds > 0;

  useEffect(() => {
    if (!pauseUntil) return undefined;
    const interval = setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= pauseUntil) clearInterval(interval);
    }, 500);
    return () => clearInterval(interval);
  }, [pauseUntil]);

  function setCaptchaToken(token) {
    const version = captcha.version;
    setCaptcha((current) => current.version === version
      ? { ...current, token: typeof token === 'string' ? token : '' }
      : current);
  }

  function retryCaptcha() {
    setCaptcha((current) => ({ required: false, token: '', version: current.version + 1 }));
    setSubmitError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setErrors((currentErrors) => clearFieldErrors(currentErrors, name));
    setSubmitError('');
    if (name === 'email' && normalizeLoginEmail(value) !== loginEmail) {
      retryCaptcha();
      setNow(Date.now());
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submittingRef.current || isSubmitting || Date.now() < pauseUntil || (captcha.required && !captcha.token)) {
      return;
    }

    const validationErrors = validateLoginForm(form);

    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      focusFirstInvalidField(validationErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError('');
    // Una prueba se consume en cada solicitud y no se reutiliza tras un rechazo.
    setCaptcha((current) => ({ ...current, token: '', version: current.version + 1 }));

    try {
      // Un cierre de sesión en curso termina antes del login.
      await waitForSessionEnd();

      const data = await iniciarSesion({
        email: form.email,
        password: form.password,
        ...(captcha.token ? { captchaToken: captcha.token } : {}),
      });
      

      const infoUsuario = data.respuesta ? data.respuesta : data;
      const role = data.rol ?? infoUsuario.rol;
      const estadoRegistro = data.estadoRegistro ?? infoUsuario.estadoRegistro;

      login({
        email: form.email,
        role,
        estadoRegistro,
        idUsuario: infoUsuario.idUsuario,
        alcance: infoUsuario.alcance,
        limiteInactividadMinutos: infoUsuario.limiteInactividadMinutos,
      });

      // Con un registro a medias no se salta el paso pendiente.
      const path = getPostLoginPath(estadoRegistro);
      const returnPath =
        path === '/app' ? getReturnPath(locationState?.from, role) : null;

      navigate(returnPath ?? path, { replace: true });
    } catch (error) {
      const { message, captchaRequired, retrySeconds } = describeLoginError(error);
      // El token enviado ya se descartó: el actual es del widget nuevo y puede
      // haber llegado antes del rechazo. Solo se borra si el widget se retira.
      setCaptcha((current) => {
        const required = captchaRequired ?? current.required;
        return { ...current, required, token: required ? current.token : '' };
      });
      if (retrySeconds > 0) {
        const currentTime = Date.now();
        setNow(currentTime);
        setPauseDeadlines((current) => new Map(current).set(loginEmail, currentTime + retrySeconds * 1000));
      } else {
        setSubmitError(message);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  function goBack() {
    navigate('/');
  }

  function goToRecover() {
    navigate('/recuperar');
  }

  function goToCreateAccount() {
    navigate('/registro/cuenta');
  }

  return {
    form,
    errors,
    wasClosedByInactivity,
    remoteLogoutUnconfirmed,
    submitError,
    isSubmitting,
    isPaused,
    remainingSeconds,
    captchaRequired: captcha.required,
    captchaToken: captcha.token,
    captchaVersion: captcha.version,
    setCaptchaToken,
    retryCaptcha,
    handleChange,
    handleSubmit,
    goBack,
    goToRecover,
    goToCreateAccount,
  };
}
