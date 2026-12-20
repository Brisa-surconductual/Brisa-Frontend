import { describe, expect, it, vi } from 'vitest';

import { hookStub, renderDirect } from '../test-utils/hookHarness.js';
import { useCaptcha } from './useCaptcha.js';

vi.mock('react', async (importOriginal) =>
  (await import('../test-utils/hookHarness.js')).mockReact(await importOriginal()),
);

const render = (siteKey, values) => renderDirect(() => useCaptcha(siteKey), values);

describe('useCaptcha', () => {
  it('sin site key no exige verificación', () => {
    expect(render('  ')).toMatchObject({ enabled: false, ready: true, token: '' });
  });

  it('con site key solo está listo cuando hay token', () => {
    expect(render('site')).toMatchObject({ enabled: true, ready: false });
    expect(render('site', { 0: { token: 't', version: 0 } })).toMatchObject({ ready: true, token: 't' });
  });

  it('al reiniciar descarta el token y cambia la versión del widget', () => {
    render('site', { 0: { token: 't', version: 2 } }).reset();
    const updater = hookStub.setters[0].mock.calls[0][0];

    expect(updater({ token: 't', version: 2 })).toEqual({ token: '', version: 3 });
  });
});
