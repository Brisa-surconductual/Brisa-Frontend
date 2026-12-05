import { describe, expect, it, vi } from 'vitest';

import { ESTADO_CONVERSACION } from './conversationState.js';
import { avisarSalidaCompletada } from './salidaCompletada.js';

const avisos = (estado) => {
  const dispatchEvent = vi.fn();
  avisarSalidaCompletada(estado, { dispatchEvent });

  return dispatchEvent.mock.calls.map(([evento]) => evento.type);
};

describe('avisarSalidaCompletada (RF-49)', () => {
  it('con la sesión completada emite el evento con su nombre fijo', () => {
    expect(avisos(ESTADO_CONVERSACION.COMPLETADA)).toEqual([
      'brisa:chat-sesion-completada-salida',
    ]);
  });

  it.each([ESTADO_CONVERSACION.CARGANDO, ESTADO_CONVERSACION.AVANZANDO])(
    'en %s no emite',
    (estado) => {
      expect(avisos(estado)).toEqual([]);
    },
  );
});
