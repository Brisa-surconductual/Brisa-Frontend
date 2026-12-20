import { ShieldCheck } from 'lucide-react';
import { CaptchaWidget } from '../../../components/CaptchaWidget/index.js';
import { LoginNotice } from './LoginNotice.jsx';

/** Verificación que el backend exige tras varios intentos fallidos (RF-02). */
export function LoginCaptcha({ disabled, onToken, onRetry }) {
  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();
  if (siteKey) return <CaptchaWidget siteKey={siteKey} onToken={onToken} />;

  return (
    <LoginNotice
      tone="warning"
      icon={ShieldCheck}
      title="Verificación de seguridad requerida"
      role="status"
    >
      La verificación aún no está disponible. Intenta nuevamente más tarde o
      recupera tu contraseña.
      <button
        type="button"
        disabled={disabled}
        onClick={onRetry}
        className="ml-[var(--space-2)] inline-flex min-h-[44px] items-center border-0 bg-transparent p-0 font-semibold underline underline-offset-4 disabled:opacity-60"
      >
        Volver a intentar
      </button>
    </LoginNotice>
  );
}
