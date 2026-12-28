import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { toApiError } from '@/shared/utils/apiError.js';

import { describirErrorInicio } from '../../services/sesionConversacional.js';
import { ESTADO_PANTALLA_ENTRADA } from '../../types/estadoPantallaEntrada.js';

import { ChatEntryPage } from './ChatEntryPage.jsx';

let pageState;

vi.mock('./hooks/useChatEntryPage.js', () => ({
  useChatEntryPage: () => pageState,
}));

const sesion = {
  reanudada: true,
  sesion: { fechaUltimaInteraccion: '2026-11-05T15:00:00.000Z' },
  ubicacionTemporal: { nombreUnidad: 'Semana 1', finalizadoPrograma: false },
};

function render(state) {
  pageState = {
    estado: ESTADO_PANTALLA_ENTRADA.CARGANDO,
    sesion: null,
    error: null,
    retry: () => {},
    goHome: () => {},
    goLogin: () => {},
    goConversation: () => {},
    ...state,
  };

  return renderToStaticMarkup(<ChatEntryPage />);
}

describe('ChatEntryPage (RF-24)', () => {
  it('cargando: aviso accesible ocupado y sin botones', () => {
    const html = render({});

    expect(html).toContain('Preparando tu sesión');
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('<button');
  });

  it('reanudando: muestra la unidad y la última actividad', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.REANUDANDO,
      sesion,
    });

    expect(html).toContain('Retomamos donde quedaste');
    expect(html).toContain('Semana 1');
    expect(html).toContain('Última actividad');
  });

  it('RF-32: recuperada_desde_historial true muestra el aviso discreto', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.REANUDANDO,
      sesion: { ...sesion, recuperadaDesdeHistorial: true },
    });

    expect(html).toContain('Retomamos donde quedaste');
    expect(html).toContain(
      'BRISA recuperó el último punto válido de tu conversación.',
    );
    expect(html).not.toContain('role="alert"');
  });

  it('RF-32: recuperada_desde_historial false no muestra el aviso', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.REANUDANDO,
      sesion: { ...sesion, recuperadaDesdeHistorial: false },
    });

    expect(html).toContain('Retomamos donde quedaste');
    expect(html).not.toContain('recuperó el último punto válido');
  });

  it('lista: sesión nueva desde el inicio', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.LISTA,
      sesion: { ...sesion, reanudada: false },
    });

    expect(html).toContain('Tu sesión está lista');
  });

  it('lista muestra «Comenzar» y reanudando «Continuar» (D2)', () => {
    const lista = render({
      estado: ESTADO_PANTALLA_ENTRADA.LISTA,
      sesion: { ...sesion, reanudada: false },
    });
    const reanudando = render({
      estado: ESTADO_PANTALLA_ENTRADA.REANUDANDO,
      sesion,
    });

    expect(lista).toContain('Comenzar');
    expect(lista).not.toContain('Continuar');
    expect(reanudando).toContain('Continuar');
    expect(reanudando).not.toContain('Comenzar');
  });

  it.each([
    [
      { programaCompletado: true, siguienteUnidad: null },
      ['¡Completaste el programa!', 'todas las unidades'],
    ],
    [
      {
        programaCompletado: false,
        siguienteUnidad: {
          nombre: 'Semana 2',
          fechaApertura: '2026-12-16T05:00:00.000Z',
        },
      },
      ['¡Terminaste esta unidad!', '«Semana 2», se abre el 16 de diciembre'],
    ],
  ])(
    'completada: dice qué sigue, sin «Comenzar» ni «Continuar»',
    (avance, textos) => {
      const html = render({
        estado: ESTADO_PANTALLA_ENTRADA.COMPLETADA,
        sesion: { ...sesion, reanudada: false, completada: true, ...avance },
      });

      for (const texto of textos) expect(html).toContain(texto);
      expect(html).toContain('Ver conversación');
      expect(html).toContain('Volver al inicio');
      expect(html).not.toContain('Comenzar');
      expect(html).not.toContain('Continuar');
      expect(html).not.toContain('<form');
      expect(html).not.toContain('<input');
    },
  );

  it('antes de la primera unidad informa cuándo empieza, sin tratarlo como error', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.ERROR,
      error: describirErrorInicio(
        toApiError({
          response: {
            status: 409,
            data: {
              codigo: 'UNIDAD_NO_INICIADA',
              message: 'La unidad no ha iniciado.',
              detalles: { habilita_aprox: '2026-12-08T05:00:00.000Z' },
            },
          },
        }),
      ),
    });

    expect(html).toContain('Tu primera unidad se abre el 8 de diciembre.');
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('Reintentar');
  });

  it('completada: usa solo tokens de diseño', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.COMPLETADA,
      sesion: { ...sesion, completada: true },
    });

    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });

  it('error reintentable: mensaje del backend tal cual, con Reintentar', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.ERROR,
      error: {
        mensaje: 'Error al recuperar el estado de la conversación.',
        reintentable: true,
        requiereLogin: false,
      },
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain('Error al recuperar el estado de la conversación.');
    expect(html).toContain('Reintentar');
    expect(html).toContain('Volver al inicio');
    expect(html).not.toContain('Iniciar sesión');
  });

  it('error no reintentable: sin Reintentar', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.ERROR,
      error: {
        mensaje: 'No disponible.',
        reintentable: false,
        requiereLogin: false,
      },
    });

    expect(html).not.toContain('Reintentar');
    expect(html).toContain('Volver al inicio');
  });

  it('error 401: ofrece iniciar sesión', () => {
    const html = render({
      estado: ESTADO_PANTALLA_ENTRADA.ERROR,
      error: {
        mensaje: 'Debe iniciar sesión.',
        reintentable: false,
        requiereLogin: true,
      },
    });

    expect(html).toContain('Iniciar sesión');
  });
});
