import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { mountCaptcha } from '../../services/captcha.js';

const PRIVACY_URL = 'https://www.cloudflare.com/privacypolicy/';

const PROBLEMS = Object.freeze({
  blocked:
    'No pudimos cargar la verificación. Revisa tu conexión o desactiva el bloqueador de contenido e inténtalo de nuevo.',
  error: 'La verificación no pudo completarse. Inténtalo de nuevo.',
});

export function CaptchaStatus({ status, onRetry }) {
  if (status === 'loading') {
    return (
      <p role="status" className="m-0 text-[length:var(--font-size-xs)] text-[var(--text-secondary)]">
        Cargando la verificación de seguridad...
      </p>
    );
  }
  if (!PROBLEMS[status]) return null;

  return (
    <div role="alert" className="text-[length:var(--font-size-sm)] text-[var(--danger-text)]">
      {PROBLEMS[status]}
      <button
        type="button"
        onClick={onRetry}
        className="ml-[var(--space-2)] inline-flex min-h-[44px] items-center border-0 bg-transparent p-0 font-semibold underline underline-offset-4"
      >
        Volver a intentar
      </button>
    </div>
  );
}

export function CaptchaWidget({ siteKey, onToken }) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  // El widget no se vuelve a montar porque cambie la función del padre.
  const deliverToken = useEffectEvent((token) => onToken(token));

  useEffect(
    () =>
      mountCaptcha({
        container: containerRef.current,
        siteKey,
        onToken: (token) => deliverToken(token),
        onStatus: setStatus,
      }),
    [siteKey, attempt],
  );

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <div ref={containerRef} />
      <CaptchaStatus status={status} onRetry={() => setAttempt((current) => current + 1)} />
      <p className="m-0 text-[length:var(--font-size-xs)] leading-[var(--line-height-normal)] text-[var(--text-secondary)]">
        Para proteger Brisa usamos Cloudflare Turnstile, un proveedor externo
        que verifica que la solicitud no sea automática.{' '}
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="font-semibold text-[var(--brand-600)]">
          Política de privacidad
        </a>
      </p>
    </div>
  );
}
