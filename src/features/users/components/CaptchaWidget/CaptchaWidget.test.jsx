import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CaptchaStatus, CaptchaWidget } from './CaptchaWidget.jsx';

const status = (value) =>
  renderToStaticMarkup(<CaptchaStatus status={value} onRetry={() => {}} />);

describe('CaptchaWidget', () => {
  it('informa el proveedor externo y empieza cargando', () => {
    const html = renderToStaticMarkup(<CaptchaWidget siteKey="site" onToken={() => {}} />);

    expect(html).toContain('Cloudflare Turnstile');
    expect(html).toContain('proveedor externo');
    expect(html).toContain('https://www.cloudflare.com/privacypolicy/');
    expect(html).toContain('Cargando la verificación');
  });

  it('con el script bloqueado explica la causa y permite reintentar', () => {
    const html = status('blocked');

    expect(html).toContain('bloqueador');
    expect(html).toContain('Volver a intentar');
    expect(html).toContain('role="alert"');
  });

  it('ante un error del widget permite reintentar', () => {
    expect(status('error')).toContain('Volver a intentar');
  });

  it('cuando está listo no muestra avisos', () => {
    expect(status('ready')).toBe('');
  });
});
