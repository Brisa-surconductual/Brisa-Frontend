import { useEffect, useRef, useState } from 'react';

import { enviarFeedbackDemo } from './api/enviarFeedbackDemo.js';
import { resolveFeedbackModule } from './feedbackCatalog.js';
import { validateFeedback } from './feedbackValidation.js';

const TOAST_MS = 4000;
const EMPTY_FORM = Object.freeze({
  satisfaccion: null,
  accion: '',
  comentario: '',
});

export function useDemoFeedback() {
  // La ruta se captura al abrir el formulario: así el widget no depende del
  // router y puede montarse junto a los avisos globales en App.jsx.
  const [pathname, setPathname] = useState('/');
  const { modulo, acciones } = resolveFeedbackModule(pathname);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [toast, setToast] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function openForm() {
    setPathname(window.location.pathname);
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError('');
    setOpen(true);
  }

  function closeForm() {
    if (!sending) setOpen(false);
  }

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();
    const found = validateFeedback(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    setSubmitError('');
    try {
      await enviarFeedbackDemo({
        modulo,
        ruta: pathname,
        satisfaccion: form.satisfaccion,
        accion: form.accion || null,
        comentario: form.comentario.trim() || null,
      });
      setOpen(false);
      setToast(true);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(false), TOAST_MS);
    } catch (error) {
      setSubmitError(
        error.mensaje || 'No se pudo enviar el comentario. Intenta de nuevo.',
      );
    } finally {
      setSending(false);
    }
  }

  return {
    modulo,
    acciones,
    pathname,
    open,
    form,
    errors,
    sending,
    submitError,
    toast,
    openForm,
    closeForm,
    setField,
    submit,
  };
}
