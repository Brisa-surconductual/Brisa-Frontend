import { afterEach, describe, expect, it, vi } from 'vitest';

import { INTERVALO_EVALUACION_MS } from '../types/diario.js';

import { crearControladorSugerencia } from './controladorSugerencia.js';

const INICIO = '/app/estudiante';
const CONTENIDO = '/app/estudiante/cronograma/contenido-vigente';
const HISTORIAL = '/app/estudiante/diario';
const SOS = '/app/estudiante/sos';
const CHAT = '/app/estudiante/chat';

const nube = (id) => ({ idSugerencia: id, palabras: ['a'], maxSeleccion: 3 });

function preparar(respuesta = nube('s1')) {
  let reloj = 0;
  const evaluar = vi.fn().mockResolvedValue(respuesta);
  const responder = vi.fn().mockResolvedValue();
  const control = crearControladorSugerencia({
    evaluar,
    responder,
    ahora: () => reloj,
  });

  return {
    control,
    evaluar,
    responder,
    avanzar: (ms = INTERVALO_EVALUACION_MS) => (reloj += ms),
    origenes: () => evaluar.mock.calls.map(([origen]) => origen),
    visible: () => control.esVisible(),
  };
}

function diferida() {
  let resolver;
  const promesa = new Promise((resolve) => (resolver = resolve));

  return { promesa, resolver };
}

afterEach(() => vi.restoreAllMocks());

describe('momentos de evaluación', () => {
  it('el doble montaje no duplica la llamada ni cambia el origen', async () => {
    const t = preparar();

    await Promise.all([
      t.control.entrarEnRuta(INICIO, 'LOGIN'),
      t.control.entrarEnRuta(INICIO, 'LOGIN'),
    ]);

    expect(t.origenes()).toEqual(['LOGIN']);
    expect(t.visible()).toBe(true);
  });

  it('CRONOGRAMA espera 5 minutos; CHAT evalúa siempre', async () => {
    const t = preparar(null);
    await t.control.entrarEnRuta(INICIO, 'REAPERTURA');

    await t.control.entrarEnRuta(CONTENIDO);
    await t.control.alCompletarChat();
    t.avanzar();
    await t.control.entrarEnRuta(INICIO);

    expect(t.origenes()).toEqual(['REAPERTURA', 'CHAT', 'CRONOGRAMA']);
  });

  it('volver a primer plano espera la interacción, sin aviso y tras 5 min', async () => {
    const t = preparar(null);
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    t.control.alVolver();
    await t.control.alInteractuar();
    t.avanzar();
    await t.control.alInteractuar();
    t.control.alVolver();
    t.control.pausar(true);
    await t.control.alInteractuar();
    expect(t.origenes()).toEqual(['LOGIN']);

    t.control.pausar(false);
    await t.control.alInteractuar();
    expect(t.origenes()).toEqual(['LOGIN', 'REAPERTURA']);
  });

  it('sin evaluaciones simultáneas: la de chat espera su turno', async () => {
    const t = preparar();
    const primera = diferida();
    t.evaluar.mockReturnValueOnce(primera.promesa);

    const inicial = t.control.entrarEnRuta(INICIO, 'LOGIN');
    t.control.alCompletarChat();
    expect(t.origenes()).toEqual(['LOGIN']);
    primera.resolver(null);
    await inicial;

    expect(t.origenes()).toEqual(['LOGIN', 'CHAT']);
  });

  it('204 o error no muestran nada y no quitan la visible', async () => {
    const t = preparar();
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    t.evaluar.mockResolvedValueOnce(null);
    await t.control.alCompletarChat();
    t.evaluar.mockRejectedValueOnce(new Error('500'));
    await t.control.alCompletarChat();

    expect(t.control.getEstado().sugerencia.idSugerencia).toBe('s1');
  });

  it('una nueva reemplaza a la visible', async () => {
    const t = preparar();
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    t.evaluar.mockResolvedValueOnce(nube('s2'));
    await t.control.alCompletarChat();

    expect(t.control.getEstado().sugerencia.idSugerencia).toBe('s2');
  });
});

describe('pantallas', () => {
  it('lo recibido en una pantalla no permitida espera a una permitida', async () => {
    const t = preparar();

    await t.control.entrarEnRuta(CHAT, 'LOGIN');
    expect(t.visible()).toBe(false);
    await t.control.entrarEnRuta(HISTORIAL);

    expect(t.visible()).toBe(true);
    expect(t.responder).not.toHaveBeenCalled();
  });

  it.each([
    CHAT,
    `${CHAT}/sesion/1`,
    `${CHAT}/sin-conexion/1`,
    `${CHAT}/demo-sin-conexion`,
  ])(
    'arrancar en %s: se ve en Inicio aunque la respuesta llegue después',
    async (ruta) => {
      const t = preparar();
      const lenta = diferida();
      t.evaluar.mockReturnValueOnce(lenta.promesa);

      const inicial = t.control.entrarEnRuta(ruta, 'REAPERTURA');
      await t.control.entrarEnRuta(INICIO);
      expect(t.visible()).toBe(false);
      lenta.resolver(nube('s1'));
      await inicial;

      expect(t.visible()).toBe(true);
      expect(t.origenes()).toEqual(['REAPERTURA']);
      expect(t.responder).not.toHaveBeenCalled();
    },
  );

  it('navegar desde donde se veía la ignora y no reaparece', async () => {
    const t = preparar();
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    await t.control.entrarEnRuta(HISTORIAL);
    await t.control.alCompletarChat();

    expect(t.responder.mock.calls).toEqual([['s1']]);
    expect(t.visible()).toBe(false);
  });

  it.each([
    ['visible', INICIO],
    ['en memoria', CHAT],
  ])(
    'pasar por SOS con la sugerencia %s la aparta sin responder',
    async (_c, ruta) => {
      const t = preparar();
      await t.control.entrarEnRuta(ruta, 'LOGIN');

      await t.control.entrarEnRuta(SOS);
      t.avanzar();
      await t.control.entrarEnRuta(INICIO);

      expect(t.visible()).toBe(false);
      expect(t.responder).not.toHaveBeenCalled();
    },
  );
});

describe('respuestas', () => {
  it('ignorar responde una sola vez y calla el fallo', async () => {
    const t = preparar();
    t.responder.mockRejectedValue(new Error('409'));
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    t.control.ignorar();
    t.control.ignorar();
    await t.control.alCompletarChat();

    expect(t.responder).toHaveBeenCalledTimes(1);
    expect(t.visible()).toBe(false);
  });

  it.each([
    ['con éxito envía el id', undefined, { idSugerencia: 's1' }],
    ['con fallo navega sin id', new Error('409'), {}],
  ])('aceptar %s', async (_caso, error, extra) => {
    const t = preparar();
    if (error) t.responder.mockRejectedValue(error);
    const navegar = vi.fn();
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    await Promise.all([
      t.control.aceptar(['b', 'a'], navegar),
      t.control.aceptar(['b', 'a'], navegar),
    ]);
    t.control.ignorar();

    expect(t.responder.mock.calls).toEqual([['s1', ['b', 'a']]]);
    expect(navegar.mock.calls).toStrictEqual([
      [
        '/app/estudiante/diario/nueva',
        { state: { palabrasSugeridas: ['b', 'a'], ...extra } },
      ],
    ]);
  });

  it('no navega si cambió de pantalla durante la respuesta', async () => {
    const t = preparar();
    const respuesta = diferida();
    t.responder.mockReturnValue(respuesta.promesa);
    const navegar = vi.fn();
    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    const aceptando = t.control.aceptar(['a'], navegar);
    await t.control.entrarEnRuta(SOS);
    respuesta.resolver();
    await aceptando;

    expect(navegar).not.toHaveBeenCalled();
  });

  it('nada se guarda en el navegador ni se escribe en consola', async () => {
    const guardar = vi.fn();
    vi.stubGlobal('localStorage', { setItem: guardar });
    vi.stubGlobal('sessionStorage', { setItem: guardar });
    const consola = ['log', 'info', 'warn', 'error'].map((metodo) =>
      vi.spyOn(console, metodo),
    );
    const t = preparar();

    await t.control.entrarEnRuta(INICIO, 'LOGIN');
    await t.control.aceptar(['a'], vi.fn());

    expect(guardar).not.toHaveBeenCalled();
    consola.forEach((espia) => expect(espia).not.toHaveBeenCalled());
    vi.unstubAllGlobals();
  });
});

describe('sesión vencida (401)', () => {
  const vencida = { status: 401 };

  it.each([
    [401, 1],
    [500, 0],
  ])('evaluar con %i avisa %i vez', async (status, veces) => {
    const t = preparar();
    const avisar = vi.fn();
    t.evaluar.mockRejectedValue({ status });
    t.control.alVencerSesion(avisar);

    await t.control.entrarEnRuta(INICIO, 'LOGIN');

    expect(avisar).toHaveBeenCalledTimes(veces);
    expect(t.visible()).toBe(false);
  });

  it('al ignorar o aceptar también avisa, y aceptar no navega', async () => {
    const t = preparar();
    const avisar = vi.fn();
    const navegar = vi.fn();
    t.responder.mockRejectedValue(vencida);
    t.control.alVencerSesion(avisar);

    await t.control.entrarEnRuta(INICIO, 'LOGIN');
    await t.control.aceptar(['a'], navegar);
    t.evaluar.mockResolvedValue(nube('s2'));
    await t.control.alCompletarChat();
    t.control.ignorar();
    await Promise.resolve();

    expect(avisar).toHaveBeenCalledTimes(2);
    expect(navegar).not.toHaveBeenCalled();
  });
});

describe('evaluación en cola', () => {
  it('no se envía si mientras tanto apareció el aviso de inactividad', async () => {
    const t = preparar();
    const primera = diferida();
    t.evaluar.mockReturnValueOnce(primera.promesa);

    const enCurso = t.control.entrarEnRuta(INICIO, 'LOGIN');
    await t.control.alCompletarChat();
    t.control.pausar(true);
    primera.resolver(null);
    await enCurso;

    expect(t.origenes()).toEqual(['LOGIN']);
  });
});
