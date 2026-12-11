import { describe, expect, it, vi } from 'vitest';

import { onServiceWorkerMessage } from './serviceWorkerMessages.js';

function fakeWindow() {
  const listeners = new Set();

  return {
    listeners,
    win: {
      navigator: {
        serviceWorker: {
          addEventListener: (_, fn) => listeners.add(fn),
          removeEventListener: (_, fn) => listeners.delete(fn),
        },
      },
    },
  };
}

describe('onServiceWorkerMessage', () => {
  it('entrega solo mensajes con tipo y deja de escuchar al cancelar', () => {
    const { win, listeners } = fakeWindow();
    const handler = vi.fn();
    const stop = onServiceWorkerMessage(win, handler);

    listeners.forEach((fn) => fn({ data: { type: 'NOTIFICATION_OPEN' } }));
    listeners.forEach((fn) => fn({ data: 'texto' }));
    listeners.forEach((fn) => fn({ data: null }));
    expect(handler).toHaveBeenCalledTimes(1);

    stop();
    expect(listeners.size).toBe(0);
  });

  it('sin service worker no falla', () => {
    expect(() =>
      onServiceWorkerMessage({ navigator: {} }, vi.fn())(),
    ).not.toThrow();
    expect(() => onServiceWorkerMessage(undefined, vi.fn())()).not.toThrow();
  });
});
