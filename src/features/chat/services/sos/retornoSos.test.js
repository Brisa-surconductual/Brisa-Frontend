import { describe, expect, it, vi } from 'vitest';

import {
  TIPO_RETORNO_SOS,
  decidirRetornoSos,
  reanudarSesionPausada,
} from './retornoSos.js';

const PAUSADA = 'c0000000-0000-4000-8000-000000000003';
const OTRA = 'd0000000-0000-4000-8000-000000000004';

const chat = {
  modulo: 'CHAT',
  ruta: `/app/estudiante/chat/sesion/${PAUSADA}`,
  estado: null,
};
const diario = {
  modulo: 'DIARIO',
  ruta: '/app/estudiante/diario/nuevo',
  estado: null,
};

describe('decidirRetornoSos', () => {
  const ELEGIR = TIPO_RETORNO_SOS.ELEGIR_REANUDACION;

  it('desde el chat con sesión pausada: se ofrece retomar; «Ahora no» va al inicio (la pantalla del chat la retomaría)', () => {
    expect(
      decidirRetornoSos({
        resultado: {
          sesionPausada: { idSesion: PAUSADA, idNodoActual: 'n7' },
          contextoRetorno: chat,
        },
      }),
    ).toEqual({
      tipo: ELEGIR,
      idSesion: PAUSADA,
      idNodo: 'n7',
      ruta: '/app/estudiante',
    });
  });

  it.each([
    ['DIARIO', diario.ruta],
    ['CRONOGRAMA', '/app/estudiante/cronograma'],
    ['PERFIL', '/app/estudiante/perfil'],
    ['OTRO', '/app/estudiante'],
  ])(
    'desde %s con sesión pausada: también se ofrece retomar; «Ahora no» vuelve a su ruta',
    (modulo, ruta) => {
      expect(
        decidirRetornoSos({
          resultado: {
            sesionPausada: { idSesion: PAUSADA, idNodoActual: 'n7' },
            contextoRetorno: { modulo, ruta, estado: null },
          },
        }),
      ).toEqual({ tipo: ELEGIR, idSesion: PAUSADA, idNodo: 'n7', ruta });
    },
  );

  it('sin sesión previa no se ofrece retomar: vuelve a la ruta del chat', () => {
    expect(
      decidirRetornoSos({
        resultado: {
          sesionPausada: null,
          contextoRetorno: { ...chat, ruta: '/app/estudiante/chat' },
        },
      }),
    ).toEqual({ tipo: TIPO_RETORNO_SOS.RUTA, ruta: '/app/estudiante/chat' });
  });

  it('sin resultado de cierre: usa lo conocido de la activación (nodo desconocido)', () => {
    expect(
      decidirRetornoSos({
        intervencion: { sesionPausada: { idSesion: PAUSADA } },
        contexto: diario,
      }),
    ).toEqual({
      tipo: ELEGIR,
      idSesion: PAUSADA,
      idNodo: null,
      ruta: diario.ruta,
    });
  });

  it.each([
    ['URL externa', { modulo: 'OTRO', ruta: 'https://x.example' }],
    ['host relativo', { modulo: 'DIARIO', ruta: '//x.example/app' }],
    ['área administrativa', { modulo: 'OTRO', ruta: '/app/administrativo' }],
    ['la propia pantalla SOS', { modulo: 'OTRO', ruta: '/app/estudiante/sos' }],
    [
      'segmento ..',
      { modulo: 'DIARIO', ruta: '/app/estudiante/../administrativo' },
    ],
    ['módulo desconocido', { modulo: 'X', ruta: '/app/estudiante/diario' }],
  ])(
    'ruta de retorno insegura (%s): se ignora y se vuelve al inicio',
    (_caso, contextoRetorno) => {
      expect(decidirRetornoSos({ resultado: { contextoRetorno } })).toEqual({
        tipo: TIPO_RETORNO_SOS.RUTA,
        ruta: '/app/estudiante',
      });
      expect(
        decidirRetornoSos({
          resultado: {
            contextoRetorno,
            sesionPausada: { idSesion: PAUSADA, idNodoActual: null },
          },
        }),
      ).toMatchObject({ tipo: ELEGIR, ruta: '/app/estudiante' });
    },
  );
});

describe('decidirRetornoSos con otra intervención abierta (409 INTERVENCION_EN_CURSO)', () => {
  it.each([
    ['conversación', chat],
    ['entrada del chat', { ...chat, ruta: '/app/estudiante/chat' }],
  ])(
    'desde el chat (%s): vuelve al inicio, no a una pantalla que llame a /iniciar',
    (_caso, contexto) => {
      expect(
        decidirRetornoSos({ contexto, otraIntervencionAbierta: true }),
      ).toEqual({ tipo: TIPO_RETORNO_SOS.RUTA, ruta: '/app/estudiante' });
    },
  );

  it('desde otro módulo con ruta segura: vuelve a su ruta', () => {
    expect(
      decidirRetornoSos({ contexto: diario, otraIntervencionAbierta: true }),
    ).toEqual({ tipo: TIPO_RETORNO_SOS.RUTA, ruta: diario.ruta });
  });

  it('ruta insegura o sin contexto: vuelve al inicio', () => {
    expect(
      decidirRetornoSos({
        contexto: { modulo: 'OTRO', ruta: 'https://x.example' },
        otraIntervencionAbierta: true,
      }).ruta,
    ).toBe('/app/estudiante');
    expect(decidirRetornoSos({ otraIntervencionAbierta: true }).ruta).toBe(
      '/app/estudiante',
    );
  });

  it('sin la marca (otros errores de activación) el retorno desde el chat no cambia', () => {
    expect(decidirRetornoSos({ contexto: chat })).toEqual({
      tipo: TIPO_RETORNO_SOS.RUTA,
      ruta: chat.ruta,
    });
  });
});

describe('reanudarSesionPausada (RF-32)', () => {
  const modelo = (idSesion, idNodo) => ({
    sesion: { idSesion },
    conversacion: { nodo: { idNodo } },
  });

  it('misma sesión y mismo nodo: reanudación exacta con un solo /iniciar', async () => {
    const iniciar = vi.fn().mockResolvedValue('data');
    const mapear = vi.fn(() => modelo(PAUSADA, 'n7'));

    await expect(
      reanudarSesionPausada(
        { idSesion: PAUSADA, idNodo: 'n7' },
        { iniciar, mapear },
      ),
    ).resolves.toMatchObject({
      exacta: true,
      destino: `/app/estudiante/chat/sesion/${PAUSADA}`,
    });
    expect(iniciar).toHaveBeenCalledTimes(1);
    expect(mapear).toHaveBeenCalledWith('data');
  });

  it('otro nodo u otra sesión: no es exacta', async () => {
    const otroNodo = await reanudarSesionPausada(
      { idSesion: PAUSADA, idNodo: 'n7' },
      { iniciar: async () => ({}), mapear: () => modelo(PAUSADA, 'n8') },
    );
    const otraSesion = await reanudarSesionPausada(
      { idSesion: PAUSADA, idNodo: null },
      { iniciar: async () => ({}), mapear: () => modelo(OTRA, 'n1') },
    );

    expect(otroNodo).toMatchObject({
      exacta: false,
      mismaSesion: true,
      mismoNodo: false,
    });
    expect(otraSesion).toMatchObject({ exacta: false, mismaSesion: false });
  });

  it('el error de /iniciar sube tal cual', async () => {
    const error = { status: 401 };

    await expect(
      reanudarSesionPausada(
        { idSesion: PAUSADA, idNodo: null },
        { iniciar: () => Promise.reject(error) },
      ),
    ).rejects.toBe(error);
  });
});
