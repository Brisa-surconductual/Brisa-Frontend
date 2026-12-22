import { beforeEach, describe, expect, it, vi } from 'vitest';

import { iniciarSesionConversacional } from '../../../api/sesion/iniciarSesionConversacional.js';
import { FASE_SOS } from '../../../types/sos.js';

import {
  ESTADO_RETORNO,
  useSosInterventionPage,
} from './useSosInterventionPage.js';

/*
 * RF-43 v2.0: «Retomar» y «Ahora no» con una sesión de terapia pausada.
 * Sin DOM: el hook se invoca como función; los setters de estado se
 * registran para comprobar a qué estado pasa.
 */
const h = vi.hoisted(() => ({
  setters: [],
  navigate: null,
  controlador: null,
}));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState: (inicial) => {
    const setter = vi.fn();
    h.setters.push(setter);
    return [typeof inicial === 'function' ? inicial() : inicial, setter];
  },
  useRef: (inicial) => ({ current: inicial }),
  useEffect: () => {},
  useSyncExternalStore: (_suscribir, leer) => leer(),
}));

vi.mock('react-router-dom', () => ({ useNavigate: () => h.navigate }));

vi.mock('../../../api/sesion/iniciarSesionConversacional.js', () => ({
  iniciarSesionConversacional: vi.fn(),
}));

// El modelo de /iniciar ya llega mapeado en estas pruebas.
vi.mock(
  '../../../services/sesionConversacional.js',
  async (importOriginal) => ({
    ...(await importOriginal()),
    mapInicioSesion: (data) => data,
  }),
);

vi.mock('../../../services/sos/intervencionSosActual.js', () => ({
  intervencionSosActual: () => h.controlador,
  descartarIntervencionSos: vi.fn(),
  solicitarIntervencionSos: vi.fn(),
}));

const PAUSADA = 'c0000000-0000-4000-8000-000000000003';
const OTRA = 'd0000000-0000-4000-8000-000000000004';
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function controlador({
  sesionPausada,
  contexto,
  fase = FASE_SOS.FINALIZADA,
  // Lo conocido de la activación (sin resultado de cierre).
  pausadaActivacion = null,
  resultado = 'confirmado',
  estadoDesconocido = false,
}) {
  const estado = Object.freeze({
    fase,
    intervencion: { sesionPausada: pausadaActivacion, recursos: [] },
    restanteMs: 0,
    nodo: null,
    secuencia: 1,
    enviando: false,
    errorEnvio: null,
    accionErrorEnvio: null,
    cargandoNodo: false,
    errorNodo: null,
    resultado:
      resultado === 'confirmado'
        ? {
            estado: 'COMPLETA',
            duracionSegundos: 40,
            sesionPausada,
            contextoRetorno: contexto,
          }
        : null,
    estadoDesconocido,
    error: null,
    requiereLogin: false,
  });

  return { contexto, leer: () => estado, suscribir: () => () => {} };
}

const diario = { modulo: 'DIARIO', ruta: '/app/estudiante/diario/nuevo' };
const chat = {
  modulo: 'CHAT',
  ruta: `/app/estudiante/chat/sesion/${PAUSADA}`,
};
const pausada = { idSesion: PAUSADA, idNodoActual: 'n7' };
const modelo = (idSesion, idNodo) => ({
  sesion: { idSesion },
  conversacion: { nodo: { idNodo } },
});

// useState: [0] controlador, [1] retorno.
const setRetorno = () => h.setters[1];

beforeEach(() => {
  h.setters = [];
  h.navigate = vi.fn();
  vi.mocked(iniciarSesionConversacional).mockReset();
});

describe('useSosInterventionPage: sesión pausada (RF-43 v2.0)', () => {
  it('«Ahora no» no llama a /iniciar y vuelve a la ruta de origen validada', () => {
    h.controlador = controlador({ sesionPausada: pausada, contexto: diario });
    const pagina = useSosInterventionPage();

    expect(pagina.elegirReanudacion).toBe(true);
    pagina.ahoraNo();

    expect(iniciarSesionConversacional).not.toHaveBeenCalled();
    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante/diario/nuevo', {
      replace: true,
    });
  });

  it('«Ahora no» desde el chat va al inicio (la pantalla del chat retomaría la sesión)', () => {
    h.controlador = controlador({ sesionPausada: pausada, contexto: chat });
    useSosInterventionPage().ahoraNo();

    expect(iniciarSesionConversacional).not.toHaveBeenCalled();
    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante', {
      replace: true,
    });
  });

  it('«Ahora no» con una ruta externa va al inicio', () => {
    h.controlador = controlador({
      sesionPausada: pausada,
      contexto: { modulo: 'OTRO', ruta: 'https://x.example' },
    });
    useSosInterventionPage().ahoraNo();

    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante', {
      replace: true,
    });
  });

  it('«Retomar»: un solo /iniciar aunque se pulse dos veces; misma sesión y nodo abre la conversación', async () => {
    vi.mocked(iniciarSesionConversacional).mockResolvedValue(
      modelo(PAUSADA, 'n7'),
    );
    h.controlador = controlador({ sesionPausada: pausada, contexto: diario });
    const pagina = useSosInterventionPage();

    pagina.retomar();
    pagina.retomar();
    // Mientras se retoma, «Ahora no» no navega.
    pagina.ahoraNo();
    await flush();

    expect(iniciarSesionConversacional).toHaveBeenCalledTimes(1);
    expect(setRetorno()).toHaveBeenCalledWith({
      estado: ESTADO_RETORNO.REANUDANDO,
    });
    expect(h.navigate).toHaveBeenCalledTimes(1);
    expect(h.navigate).toHaveBeenCalledWith(
      `/app/estudiante/chat/sesion/${PAUSADA}`,
      { replace: true },
    );
  });

  it.each([
    ['otro nodo', modelo(PAUSADA, 'n8'), true],
    ['otra sesión', modelo(OTRA, 'n1'), false],
  ])(
    '«Retomar» con %s: no navega y avisa (reanudación no exacta)',
    async (_caso, respuesta, mismaSesion) => {
      vi.mocked(iniciarSesionConversacional).mockResolvedValue(respuesta);
      h.controlador = controlador({ sesionPausada: pausada, contexto: chat });

      useSosInterventionPage().retomar();
      await flush();

      expect(h.navigate).not.toHaveBeenCalled();
      expect(setRetorno()).toHaveBeenLastCalledWith(
        expect.objectContaining({
          estado: ESTADO_RETORNO.NO_EXACTO,
          mismaSesion,
          destino: `/app/estudiante/chat/sesion/${respuesta.sesion.idSesion}`,
        }),
      );
    },
  );

  it('«Retomar» con error de /iniciar: queda el error y se puede volver a elegir', async () => {
    vi.mocked(iniciarSesionConversacional).mockRejectedValue({
      status: 503,
      codigo: 'SERVICIO_NO_DISPONIBLE',
      mensaje: 'No disponible.',
      campo: null,
      reintentable: true,
    });
    h.controlador = controlador({ sesionPausada: pausada, contexto: diario });
    const pagina = useSosInterventionPage();

    pagina.retomar();
    await flush();

    expect(h.navigate).not.toHaveBeenCalled();
    expect(setRetorno()).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: ESTADO_RETORNO.ERROR }),
    );
    // Terminó el intento: «Ahora no» vuelve a funcionar.
    pagina.ahoraNo();
    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante/diario/nuevo', {
      replace: true,
    });
  });

  it('sin sesión pausada no se ofrece retomar y «volver» no llama a /iniciar', () => {
    h.controlador = controlador({ sesionPausada: null, contexto: diario });
    const pagina = useSosInterventionPage();

    expect(pagina.elegirReanudacion).toBe(false);
    pagina.retomar();
    pagina.volver();

    expect(iniciarSesionConversacional).not.toHaveBeenCalled();
    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante/diario/nuevo', {
      replace: true,
    });
  });

  it.each([FASE_SOS.ERROR_FINALIZACION, FASE_SOS.FINALIZANDO])(
    'con el cierre sin confirmar (%s) no se ofrece ni ejecuta «Retomar»: no hay /iniciar',
    (fase) => {
      h.controlador = controlador({
        fase,
        resultado: null,
        pausadaActivacion: { idSesion: PAUSADA },
        sesionPausada: null,
        contexto: chat,
      });
      const pagina = useSosInterventionPage();

      expect(pagina.elegirReanudacion).toBe(false);
      expect(pagina.reanudacionPendiente).toBe(true);
      pagina.retomar();
      // Salir sigue posible, sin reanudar: desde el chat va al inicio.
      pagina.volver();

      expect(iniciarSesionConversacional).not.toHaveBeenCalled();
      expect(setRetorno()).not.toHaveBeenCalled();
      expect(h.navigate).toHaveBeenCalledWith('/app/estudiante', {
        replace: true,
      });
    },
  );

  it('cierre confirmado tras el reintento: vuelve a ofrecerse «Retomar»', async () => {
    vi.mocked(iniciarSesionConversacional).mockResolvedValue(
      modelo(PAUSADA, 'n7'),
    );
    h.controlador = controlador({ sesionPausada: pausada, contexto: diario });
    const pagina = useSosInterventionPage();

    expect(pagina.elegirReanudacion).toBe(true);
    expect(pagina.reanudacionPendiente).toBe(false);
    pagina.retomar();
    await flush();

    expect(iniciarSesionConversacional).toHaveBeenCalledTimes(1);
  });

  it('cerrada ya por el backend (409 INTERVENCION_FINALIZADA): el cierre está hecho y se puede retomar', async () => {
    vi.mocked(iniciarSesionConversacional).mockResolvedValue(
      modelo(PAUSADA, null),
    );
    h.controlador = controlador({
      resultado: null,
      estadoDesconocido: true,
      pausadaActivacion: { idSesion: PAUSADA },
      sesionPausada: null,
      contexto: diario,
    });
    const pagina = useSosInterventionPage();

    expect(pagina.elegirReanudacion).toBe(true);
    pagina.retomar();
    await flush();

    expect(iniciarSesionConversacional).toHaveBeenCalledTimes(1);
    expect(h.navigate).toHaveBeenCalledWith(
      `/app/estudiante/chat/sesion/${PAUSADA}`,
      { replace: true },
    );
  });
});

// Activación fallida: no hay intervención propia en esta pestaña.
function controladorConErrorActivacion({ error, contexto }) {
  const estado = Object.freeze({
    fase: FASE_SOS.ERROR_ACTIVACION,
    intervencion: null,
    restanteMs: null,
    nodo: null,
    secuencia: 0,
    enviando: false,
    errorEnvio: null,
    accionErrorEnvio: null,
    cargandoNodo: false,
    errorNodo: null,
    resultado: null,
    estadoDesconocido: false,
    error,
    requiereLogin: false,
  });

  return {
    contexto,
    leer: () => estado,
    suscribir: () => () => {},
    activar: vi.fn(),
    reintentarActivacion: vi.fn(),
    cerrar: vi.fn(),
    reintentarFinalizacion: vi.fn(),
  };
}

const errorApi = (status, codigo) => ({
  status,
  codigo,
  mensaje: `Mensaje ${codigo}`,
  campo: null,
  reintentable: false,
});
const EN_CURSO_409 = errorApi(409, 'INTERVENCION_EN_CURSO');

describe('useSosInterventionPage: 409 INTERVENCION_EN_CURSO al activar', () => {
  it.each([chat, { ...chat, ruta: '/app/estudiante/chat' }])(
    'desde el chat ($ruta): vuelve al inicio, sin /iniciar ni tocar la otra intervención',
    (contexto) => {
      h.controlador = controladorConErrorActivacion({
        error: EN_CURSO_409,
        contexto,
      });
      const pagina = useSosInterventionPage();

      expect(pagina.elegirReanudacion).toBe(false);
      pagina.volver();

      expect(h.navigate).toHaveBeenCalledWith('/app/estudiante', {
        replace: true,
      });
      expect(iniciarSesionConversacional).not.toHaveBeenCalled();
      expect(h.controlador.cerrar).not.toHaveBeenCalled();
      expect(h.controlador.reintentarFinalizacion).not.toHaveBeenCalled();
      expect(h.controlador.activar).not.toHaveBeenCalled();
      expect(h.controlador.reintentarActivacion).not.toHaveBeenCalled();
    },
  );

  it('desde otro módulo con ruta segura: vuelve a su ruta', () => {
    h.controlador = controladorConErrorActivacion({
      error: EN_CURSO_409,
      contexto: diario,
    });
    useSosInterventionPage().volver();

    expect(h.navigate).toHaveBeenCalledWith('/app/estudiante/diario/nuevo', {
      replace: true,
    });
    expect(iniciarSesionConversacional).not.toHaveBeenCalled();
  });

  it.each([
    [404, 'SIN_FLUJO_SOS'],
    [403, 'CSRF_INVALIDO'],
  ])(
    'otro error de activación (%s %s): el retorno desde el chat no cambia',
    (status, codigo) => {
      h.controlador = controladorConErrorActivacion({
        error: errorApi(status, codigo),
        contexto: chat,
      });
      useSosInterventionPage().volver();

      expect(h.navigate).toHaveBeenCalledWith(chat.ruta, { replace: true });
    },
  );
});
