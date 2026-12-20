import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loadTurnstile, mountCaptcha } from './captcha.js';

function fakeBrowser() {
  const scripts = [];
  const doc = {
    createElement: () => {
      const script = { remove: () => scripts.splice(scripts.indexOf(script), 1) };
      return script;
    },
    head: { appendChild: (script) => scripts.push(script) },
  };
  return { win: {}, doc, scripts };
}

describe('Carga del script de Turnstile', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('inserta un solo script y entrega la API al cargar', async () => {
    const browser = fakeBrowser();
    const first = loadTurnstile(browser);
    const second = loadTurnstile(browser);

    expect(browser.scripts).toHaveLength(1);
    expect(browser.scripts[0].src).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    );

    const api = { render: () => 'id' };
    browser.win.turnstile = api;
    browser.scripts[0].onload();

    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });

  it('si el script está bloqueado lo retira y permite reintentar', async () => {
    const browser = fakeBrowser();
    const attempt = loadTurnstile(browser);
    browser.scripts[0].onerror();

    await expect(attempt).rejects.toThrow();
    expect(browser.scripts).toHaveLength(0);

    loadTurnstile(browser).catch(() => {});
    expect(browser.scripts).toHaveLength(1);
  });

  it('da por bloqueado el script que no responde en 10 s', async () => {
    const browser = fakeBrowser();
    const attempt = expect(loadTurnstile(browser)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_000);
    await attempt;
  });
});

describe('Montaje del widget', () => {
  function mount(load) {
    const onToken = vi.fn();
    const onStatus = vi.fn();
    const cleanup = mountCaptcha({ container: {}, siteKey: 'site', onToken, onStatus, load });
    return { onToken, onStatus, cleanup };
  }

  function fakeApi() {
    const api = { options: null, remove: vi.fn() };
    api.render = (_container, options) => {
      api.options = options;
      return 'widget-1';
    };
    return api;
  }

  it('entrega el token y lo vacía cuando vence', async () => {
    const api = fakeApi();
    const { onToken, onStatus } = mount(() => Promise.resolve(api));
    await Promise.resolve();

    expect(api.options.sitekey).toBe('site');
    api.options.callback('token-1');
    api.options['expired-callback']();

    expect(onToken.mock.calls).toEqual([['token-1'], ['']]);
    expect(onStatus).toHaveBeenLastCalledWith('ready');
  });

  it('informa el error del widget sin dejar token', async () => {
    const api = fakeApi();
    const { onToken, onStatus } = mount(() => Promise.resolve(api));
    await Promise.resolve();
    api.options['error-callback']();

    expect(onToken).toHaveBeenLastCalledWith('');
    expect(onStatus).toHaveBeenLastCalledWith('error');
  });

  it('informa cuando el script no carga', async () => {
    const { onStatus } = mount(() => Promise.reject(new Error('bloqueado')));
    await new Promise((resolve) => setTimeout(resolve));

    expect(onStatus).toHaveBeenLastCalledWith('blocked');
  });

  it('retira el widget al desmontar', async () => {
    const api = fakeApi();
    const { cleanup } = mount(() => Promise.resolve(api));
    await Promise.resolve();
    cleanup();

    expect(api.remove).toHaveBeenCalledWith('widget-1');
  });
});
