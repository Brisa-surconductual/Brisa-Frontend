import { describe, expect, it, vi } from 'vitest';

import { crearEnvioUnico } from './envioUnico.js';

describe('crearEnvioUnico', () => {
  it('dos intentos seguidos hacen una sola llamada', async () => {
    const guarda = crearEnvioUnico();
    const enviar = vi.fn(
      () => new Promise((resolve) => setTimeout(resolve, 5)),
    );

    await Promise.all([guarda.intentar(enviar), guarda.intentar(enviar)]);

    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it('devuelve el resultado del primer envío', async () => {
    const guarda = crearEnvioUnico();

    await expect(guarda.intentar(async () => 'ok')).resolves.toBe('ok');
  });

  it('tras terminar permite un nuevo envío', async () => {
    const guarda = crearEnvioUnico();
    const enviar = vi.fn(async () => 1);

    await guarda.intentar(enviar);
    await guarda.intentar(enviar);

    expect(enviar).toHaveBeenCalledTimes(2);
  });

  it('tras un rechazo se puede reintentar', async () => {
    const guarda = crearEnvioUnico();
    const falla = vi.fn(async () => {
      throw new Error('x');
    });
    const ok = vi.fn(async () => 'ok');

    await expect(guarda.intentar(falla)).rejects.toThrow('x');
    await expect(guarda.intentar(ok)).resolves.toBe('ok');
  });
});
