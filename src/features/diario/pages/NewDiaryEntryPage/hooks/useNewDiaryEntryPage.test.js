import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { obtenerEstadosEmocionales } from '../../../api/catalogos/obtenerEstadosEmocionales.js';
import { obtenerConfiguracion } from '../../../api/configuracion/obtenerConfiguracion.js';
import { registrarEntrada } from '../../../api/entradas/registrarEntrada.js';
import { ACCION_ERROR } from '../../../services/entradaDiario.js';
import { CODIGO_DIARIO, TEXTO_DIARIO } from '../../../types/diario.js';
import { useNewDiaryEntryPage } from './useNewDiaryEntryPage.js';

/*
 * Hook del formulario con React y el router mínimos (entorno node) y la
 * red simulada: ninguna prueba escribe en el backend ni en la BD.
 */
const react = vi.hoisted(() => ({ setters: [], effects: [], values: {}, index: 0 }));
const router = vi.hoisted(() => ({ navigate: null, location: null }));

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal()),
  useState(initial) {
    const position = react.index;
    react.index += 1;
    const setter = vi.fn();
    react.setters.push(setter);
    const value = position in react.values ? react.values[position] : initial;
    return [typeof value === 'function' ? value() : value, setter];
  },
  useEffect(effect) {
    react.effects.push(effect);
  },
  useRef() {
    return { current: true };
  },
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => router.navigate,
  useLocation: () => router.location,
}));

vi.mock('../../../api/catalogos/obtenerEstadosEmocionales.js', () => ({ obtenerEstadosEmocionales: vi.fn() }));
vi.mock('../../../api/configuracion/obtenerConfiguracion.js', () => ({ obtenerConfiguracion: vi.fn() }));
vi.mock('../../../api/entradas/registrarEntrada.js', () => ({ registrarEntrada: vi.fn() }));

// Orden de los useState del hook.
const ID_SUGERENCIA = 1;
const CARGA = 3;
const TEXTO = 4;
const ESTADO = 6;
const NIVEL = 7;
const NO_SEGURO = 8;
const INTENTADO = 9;
const ENVIANDO = 10;
const ERROR_ENVIO = 11;
const GUARDADA = 12;

// Orden de los efectos: montaje, carga.
const EFECTO_CARGA = 1;

const LISTO = Object.freeze({ estado: 'listo', limitePalabras: 100, estados: [{ codigo: 'CALMA', nombre: 'Calma' }] });
const VALIDA = Object.freeze({ [CARGA]: LISTO, [TEXTO]: 'Hoy fue un día tranquilo', [ESTADO]: 'CALMA', [NIVEL]: 2 });

const CONSENTIMIENTO = Object.freeze({
  status: 403,
  codigo: CODIGO_DIARIO.CONSENTIMIENTO_NO_VIGENTE,
  mensaje: 'Debe aceptar el consentimiento informado para usar el diario.',
});

function render(values = {}, hook = useNewDiaryEntryPage) {
  react.setters = [];
  react.effects = [];
  react.index = 0;
  react.values = values;
  return hook();
}

const ultimo = (posicion) => react.setters[posicion].mock.lastCall?.[0];
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  router.navigate = vi.fn();
  router.location = { pathname: '/app/estudiante/diario/nueva', state: null };
  vi.stubGlobal('document', { getElementById: vi.fn(() => ({ focus: vi.fn() })) });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('useNewDiaryEntryPage: envío', () => {
  it('un segundo clic con el primer envío en curso no hace otra petición', async () => {
    let responder;
    registrarEntrada.mockImplementation(() => new Promise((resolve) => { responder = resolve; }));
    const page = render(VALIDA);

    const primero = page.enviar({ preventDefault: vi.fn() });
    const segundo = page.enviar({ preventDefault: vi.fn() });
    await tick();

    expect(registrarEntrada).toHaveBeenCalledTimes(1);
    expect(react.setters[ENVIANDO]).toHaveBeenCalledWith(true);

    responder({ idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' });
    await Promise.all([primero, segundo]);

    expect(ultimo(ENVIANDO)).toBe(false);
    // Liberada la guarda, un nuevo envío vuelve a salir.
    registrarEntrada.mockResolvedValue({ idEntrada: 'e-2', fechaHoraRegistro: '2026-12-06T15:01:00Z' });
    await page.enviar();
    expect(registrarEntrada).toHaveBeenCalledTimes(2);
  });

  it('éxito: guarda la respuesta del servidor (con su fecha) y no reutiliza la sugerencia', async () => {
    const registro = { idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' };
    registrarEntrada.mockResolvedValue(registro);

    await render(VALIDA).enviar();

    expect(registrarEntrada).toHaveBeenCalledWith({
      texto: 'Hoy fue un día tranquilo',
      codigoEstado: 'CALMA',
      nivel: 2,
      noSeguro: false,
      idSugerencia: null,
    });
    expect(ultimo(GUARDADA)).toBe(registro);
    expect(router.navigate).toHaveBeenCalledWith('/app/estudiante/diario/nueva', { replace: true, state: null });
  });

  it('«No estoy seguro»: viaja sin nivel numérico', async () => {
    registrarEntrada.mockResolvedValue({ idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' });

    await render({ ...VALIDA, [NIVEL]: null, [NO_SEGURO]: true }).enviar();

    expect(registrarEntrada.mock.calls[0][0]).toMatchObject({ nivel: null, noSeguro: true });
  });

  it.each([
    ['texto vacío', { [TEXTO]: '   ' }, 'diario-texto'],
    ['sin estado emocional', { [ESTADO]: null }, 'diario-estado'],
    ['sin nivel ni «No estoy seguro»', { [NIVEL]: null }, 'diario-deseo'],
    ['más de 100 palabras', { [TEXTO]: Array.from({ length: 101 }, () => 'palabra').join(' ') }, 'diario-texto'],
  ])('%s: no envía, marca el intento y enfoca el campo', async (_, cambios, campo) => {
    await render({ ...VALIDA, ...cambios }).enviar();

    expect(registrarEntrada).not.toHaveBeenCalled();
    expect(ultimo(INTENTADO)).toBe(true);
    expect(document.getElementById).toHaveBeenCalledWith(campo);
  });

  it('los errores de campo usan los textos del RF tras el intento', () => {
    const page = render({ [CARGA]: LISTO, [INTENTADO]: true });

    expect(page.errores).toEqual({
      texto: TEXTO_DIARIO.VACIO,
      estado: TEXTO_DIARIO.SIN_ESTADO,
      deseo: TEXTO_DIARIO.SIN_DESEO,
    });
  });

  it('consentimiento no vigente al guardar: aviso con acción de consentimiento, sin cerrar la sesión', async () => {
    registrarEntrada.mockRejectedValue(CONSENTIMIENTO);

    await render(VALIDA).enviar();

    expect(ultimo(ERROR_ENVIO)).toMatchObject({ accion: ACCION_ERROR.CONSENTIMIENTO, error: { status: 403 } });
    expect(router.navigate).not.toHaveBeenCalled();
    expect(react.setters[GUARDADA]).not.toHaveBeenCalled();
  });

  it('otro 403 (rol o alcance): muestra el mensaje del backend, sin enlace al consentimiento', async () => {
    registrarEntrada.mockRejectedValue({ status: 403, codigo: 'ACCESO_DENEGADO', mensaje: 'Sin acceso.' });

    await render(VALIDA).enviar();

    expect(ultimo(ERROR_ENVIO)).toMatchObject({ accion: null, error: { mensaje: 'Sin acceso.' } });
  });

  it('401 al guardar: al inicio de sesión', async () => {
    registrarEntrada.mockRejectedValue({ status: 401, codigo: 'NO_AUTENTICADO', mensaje: '' });

    await render(VALIDA).enviar();

    expect(router.navigate).toHaveBeenCalledWith('/login', { replace: true });
    expect(react.setters[ERROR_ENVIO]).not.toHaveBeenCalledWith(expect.objectContaining({ accion: expect.anything() }));
  });

  it('sin conexión al guardar: texto del RF-46', async () => {
    registrarEntrada.mockRejectedValue({ status: null, codigo: 'SIN_CONEXION', mensaje: '', reintentable: true });

    await render(VALIDA).enviar();

    expect(ultimo(ERROR_ENVIO).error.mensaje).toBe(TEXTO_DIARIO.SIN_CONEXION);
  });
});

describe('useNewDiaryEntryPage: el catálogo cambió con el formulario abierto (RF-155)', () => {
  const RECHAZO = Object.freeze({
    status: 400,
    codigo: CODIGO_DIARIO.ESTADO_INVALIDO,
    mensaje: 'El estado emocional seleccionado no está disponible.',
  });
  const VIGENTES = [{ codigo: 'NEUTRO', etiqueta: 'Neutro' }];

  it('estado retirado: carga los vigentes, quita la selección y conserva lo demás', async () => {
    registrarEntrada.mockRejectedValue(RECHAZO);
    obtenerEstadosEmocionales.mockResolvedValue(VIGENTES);

    await render(VALIDA).enviar();

    expect(ultimo(CARGA)).toEqual({ ...LISTO, estados: VIGENTES });
    expect(react.setters[ESTADO]).toHaveBeenCalledWith(null);
    expect(ultimo(ERROR_ENVIO)).toMatchObject({ error: { mensaje: RECHAZO.mensaje } });
    [TEXTO, NIVEL, NO_SEGURO].forEach((campo) => expect(react.setters[campo]).not.toHaveBeenCalled());
    expect(registrarEntrada).toHaveBeenCalledTimes(1);
    expect(ultimo(ENVIANDO)).toBe(false);
  });

  it('si no se pueden recargar, muestra el rechazo y deja el formulario como estaba', async () => {
    registrarEntrada.mockRejectedValue(RECHAZO);
    obtenerEstadosEmocionales.mockRejectedValue({ status: 503, codigo: CODIGO_DIARIO.CATALOGO_NO_VIGENTE, mensaje: '' });

    await render(VALIDA).enviar();

    expect(ultimo(ERROR_ENVIO)).toMatchObject({ error: { mensaje: RECHAZO.mensaje } });
    expect(react.setters[CARGA]).not.toHaveBeenCalled();
    expect(react.setters[ESTADO]).not.toHaveBeenCalled();
    expect(ultimo(ENVIANDO)).toBe(false);
  });

  it('otro rechazo no vuelve a pedir los estados', async () => {
    registrarEntrada.mockRejectedValue({ ...RECHAZO, codigo: CODIGO_DIARIO.DESEO_INVALIDO });

    await render(VALIDA).enviar();

    expect(obtenerEstadosEmocionales).not.toHaveBeenCalled();
  });
});

describe('useNewDiaryEntryPage: carga y sugerencia', () => {
  it('consentimiento no vigente al abrir: la pantalla queda en error con la acción de consentimiento', async () => {
    obtenerConfiguracion.mockRejectedValue(CONSENTIMIENTO);
    obtenerEstadosEmocionales.mockRejectedValue(CONSENTIMIENTO);
    render();

    react.effects[EFECTO_CARGA]();
    await tick();

    expect(ultimo(CARGA)).toMatchObject({ estado: 'error', accion: ACCION_ERROR.CONSENTIMIENTO });
  });

  it('401 al abrir: al inicio de sesión', async () => {
    obtenerConfiguracion.mockRejectedValue({ status: 401, codigo: 'NO_AUTENTICADO', mensaje: '' });
    obtenerEstadosEmocionales.mockResolvedValue([]);
    render();

    react.effects[EFECTO_CARGA]();
    await tick();

    expect(router.navigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('una sugerencia recibida por estado de ruta viaja con la entrada (id_sugerencia)', async () => {
    router.location = { pathname: '/app/estudiante/diario/nueva', state: { idSugerencia: 's-1' } };
    registrarEntrada.mockResolvedValue({ idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' });

    const page = render({ ...VALIDA });
    await page.enviar();

    expect(registrarEntrada.mock.calls[0][0].idSugerencia).toBe('s-1');
    // De un solo uso: «Escribir otra» ya no la envía.
    expect(ultimo(ID_SUGERENCIA)).toBeNull();
  });

  it('las palabras de la nube llegan escritas y cuentan para el límite (RF-45)', () => {
    router.location = { pathname: '/app/estudiante/diario/nueva', state: { palabrasSugeridas: ['calma', 'fuerza'] } };

    const page = render({ [CARGA]: LISTO });

    expect(page.texto).toBe('calma, fuerza ');
    expect(page.palabras).toBe(2);
  });

  it('una sugerencia que ya no vale no impide guardar: se envía sin ella', async () => {
    router.location = { pathname: '/app/estudiante/diario/nueva', state: { idSugerencia: 's-1' } };
    const registro = { idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' };
    registrarEntrada
      .mockRejectedValueOnce({ status: 409, codigo: CODIGO_DIARIO.SUGERENCIA_INVALIDA, mensaje: '' })
      .mockResolvedValueOnce(registro);

    await render(VALIDA).enviar();

    expect(registrarEntrada.mock.calls.map(([e]) => e.idSugerencia)).toEqual(['s-1', null]);
    expect(ultimo(GUARDADA)).toBe(registro);
  });
});
