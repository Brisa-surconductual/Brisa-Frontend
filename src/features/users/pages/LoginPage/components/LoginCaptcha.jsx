import { ShieldCheck } from 'lucide-react';
import { LoginNotice } from './LoginNotice.jsx';

/** El proveedor de captcha se conectará aquí, entregando el token de un solo uso a onToken. */
export function LoginCaptcha({ disabled, onRetry }) {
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
