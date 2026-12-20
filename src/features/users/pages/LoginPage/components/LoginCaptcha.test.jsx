import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LoginCaptcha } from './LoginCaptcha.jsx';

const render = () =>
  renderToStaticMarkup(<LoginCaptcha onToken={() => {}} onRetry={() => {}} />);

describe('Captcha del inicio de sesión', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('con site key monta el widget', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'site');

    expect(render()).toContain('Cloudflare Turnstile');
  });

  it('sin site key informa que la verificación no está disponible', () => {
    vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');

    expect(render()).toContain('La verificación aún no está disponible');
  });
});
