import { beforeEach, describe, expect, it, vi } from 'vitest';

import { crearControladorNube } from './controladorNube.js';

const INICIO = '/app/estudiante';
const CHAT = '/app/estudiante/chat/sesion/1';
const A = Object.freeze({ idSugerencia: 'a', palabras: [], maxSeleccion: 3 });
const B = Object.freeze({ ...A, idSugerencia: 'b' });

let evaluar;
let responder;
let nube;

const visible = () => nube.getEstado().sugerencia?.idSugerencia ?? null;

function diferida() {
  let resolver;
  const promesa = new Promise((listo) => {
    resolver = listo;
  });

  return { promesa, resolver };
}

beforeEach(() => {
  evaluar = vi.fn().mockResolvedValue(A);
  responder = vi.fn().mockResolvedValue();
  nube = crearControladorNube({ evaluar, responder });
});

describe('cuándo se consulta', () => {
  it('una vez al abrir la app, aunque el efecto se repita', async () => {
    await Promise.all([nube.entrarEnRuta(INICIO), nube.entrarEnRuta(INICIO)]);

    expect(evaluar.mock.calls).toEqual([['REAPERTURA']]);
    expect(visible()).toBe('a');
  });

  it('al volver a primer plano, sin esperar una interacción', async () => {
    await nube.alVolver();

    expect(evaluar).toHaveBeenCalledWith('REAPERTURA');
  });

  it('al salir de una conversación, no al entrar ni al navegar', async () => {
    await nube.entrarEnRuta(INICIO);
    await nube.entrarEnRuta(CHAT);
    expect(evaluar).toHaveBeenCalledTimes(1);

    await nube.entrarEnRuta(INICIO);
    await nube.entrarEnRuta('/app/estudiante/diario');
    expect(evaluar.mock.calls.slice(1)).toEqual([['CHAT']]);
  });

  it('un fallo no muestra nada ni se propaga', async () => {
    evaluar.mockRejectedValue({ status: 500 });

    await expect(nube.entrarEnRuta(INICIO)).resolves.toBeUndefined();
    expect(nube.getEstado()).toMatchObject({ sugerencia: null, error: null });
  });
});

describe('qué se muestra', () => {
  it('solo la más reciente', async () => {
    await nube.entrarEnRuta(INICIO);
    evaluar.mockResolvedValue(B);
    await nube.alVolver();

    expect(visible()).toBe('b');
    expect(responder).not.toHaveBeenCalled();
  });

  it('la misma nube no se reemplaza', async () => {
    await nube.entrarEnRuta(INICIO);
    const previa = nube.getEstado();
    evaluar.mockResolvedValue({ ...A });
    await nube.alVolver();

    expect(nube.getEstado()).toBe(previa);
  });

  it('se retira si el backend ya no propone ninguna', async () => {
    await nube.entrarEnRuta(INICIO);
    evaluar.mockResolvedValue(null);
    await nube.alVolver();

    expect(visible()).toBeNull();
  });

  it('una respuesta atrasada no pisa a la última', async () => {
    const lenta = diferida();
    evaluar.mockReturnValueOnce(lenta.promesa).mockResolvedValueOnce(B);
    const primera = nube.entrarEnRuta(INICIO);
    await nube.alVolver();
    lenta.resolver(A);
    await primera;

    expect(visible()).toBe('b');
  });

  it('nada llega después de cerrar la sesión', async () => {
    const lenta = diferida();
    evaluar.mockReturnValue(lenta.promesa);
    const consulta = nube.entrarEnRuta(INICIO);
    nube.salir();
    lenta.resolver(A);
    await consulta;

    expect(visible()).toBeNull();
  });
});

describe('ignorar', () => {
  it('cierra al instante y lo registra', async () => {
    await nube.entrarEnRuta(INICIO);
    nube.ignorar();

    expect(visible()).toBeNull();
    expect(responder).toHaveBeenCalledWith('a');
  });

  it('si el registro falló, no reaparece y se vuelve a enviar', async () => {
    responder.mockRejectedValueOnce({ status: null });
    await nube.entrarEnRuta(INICIO);
    nube.ignorar();
    await nube.alVolver();

    expect(visible()).toBeNull();
    expect(responder.mock.calls).toEqual([['a'], ['a']]);
  });
});

describe('aceptar', () => {
  beforeEach(() => nube.entrarEnRuta(INICIO));

  it('abre la entrada con las palabras y la sugerencia', async () => {
    await expect(nube.aceptar(['calma'])).resolves.toEqual({
      palabrasSugeridas: ['calma'],
      idSugerencia: 'a',
    });
    expect(responder).toHaveBeenCalledWith('a', ['calma']);
    expect(visible()).toBeNull();
  });

  it('sin palabras no hace nada', async () => {
    await expect(nube.aceptar([])).resolves.toBeNull();
    expect(responder).not.toHaveBeenCalled();
  });

  it('un segundo toque no repite, y con la petición en curso no se ignora', async () => {
    const lenta = diferida();
    responder.mockReturnValue(lenta.promesa);
    const primera = nube.aceptar(['calma']);

    await expect(nube.aceptar(['calma'])).resolves.toBeNull();
    nube.ignorar();
    lenta.resolver();
    await primera;

    expect(responder).toHaveBeenCalledTimes(1);
  });

  it.each([404, 409])('%i: escribe sin vincularla', async (status) => {
    responder.mockRejectedValue({ status });

    await expect(nube.aceptar(['calma'])).resolves.toEqual({
      palabrasSugeridas: ['calma'],
      idSugerencia: null,
    });
  });

  it('sin conexión: sigue abierta con el error y se puede reintentar', async () => {
    const error = { status: null, codigo: 'SIN_CONEXION' };
    responder.mockRejectedValueOnce(error);

    await expect(nube.aceptar(['calma'])).resolves.toBeNull();
    expect(nube.getEstado()).toEqual({ sugerencia: A, ocupada: false, error });
    await expect(nube.aceptar(['calma'])).resolves.toMatchObject({
      idSugerencia: 'a',
    });
  });

  it('si cambió de pantalla entretanto, no se le arrastra', async () => {
    const lenta = diferida();
    responder.mockReturnValue(lenta.promesa);
    const respuesta = nube.aceptar(['calma']);
    nube.entrarEnRuta('/app/estudiante/sos');
    lenta.resolver();

    await expect(respuesta).resolves.toBeNull();
  });
});
