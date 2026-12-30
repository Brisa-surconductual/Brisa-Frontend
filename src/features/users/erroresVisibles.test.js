import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useConsentPage } from './pages/ConsentPage/hooks/useConsentPage.js';
import { useCreateAccountPage } from './pages/CreateAccountPage/hooks/useCreateAccountPage.js';
import { useLoginPage } from './pages/LoginPage/hooks/useLoginPage.js';
import { useProgramStats } from './pages/PsychologyHomePage/hooks/useProgramStats.js';
import { useReconsentPage } from './pages/ReconsentPage/hooks/useReconsentPage.js';
import { useRecoverResetPage } from './pages/RecoverResetPage/hooks/useRecoverResetPage.js';
import { useReviewPage } from './pages/ReviewPage/hooks/useReviewPage.js';
import {
  NETWORK_ERROR,
  PENDING,
  createStorage,
  installFakeBackend,
  reply,
} from './test-utils/fakeBackend.js';
import { hookStub, renderDirect } from './test-utils/hookHarness.js';

/*
 * Lo que ve el usuario ante cada error, de extremo a extremo: el error
 * nace en el adaptador de axios y se comprueba el texto o la navegación
 * de la pantalla. Los textos van escritos a mano: los del backend son
 * los de su módulo `usuarios`.
 */
const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  auth: {},
  registration: {},
}));

vi.mock('react', async (importOriginal) =>
  (await import('./test-utils/hookHarness.js')).mockReact(
    await importOriginal(),
  ),
);
vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ pathname: '/', state: null }),
}));
vi.mock('@/app/providers/index.js', () => ({ useAuth: () => mocks.auth }));
vi.mock('./hooks/useRegistration.js', () => ({
  useRegistration: () => mocks.registration,
}));

const LOGIN = '/usuarios/iniciar-sesion';
const VERIFY = '/usuarios/registro/verificacion';
const CREATE = '/usuarios/crear/estudiante';
const CONSENT = '/usuarios/consetimeinto-vigente';
const ACCEPT = '/usuarios/actualizar-consentimiento';
const SESSION = '/usuarios/sesion/actual';
const STATS = '/usuarios/estadisticas-programa';
const RESET = '/usuarios/actualizar-contrasena';

const INTERNAL = reply(500, {
  statusCode: 500,
  message: 'Internal server error',
});
const NO_SESSION = reply(401, {
  message: 'No existe una sesión activa. Por favor, inicie sesión nuevamente.',
  error: 'Unauthorized',
  statusCode: 401,
});
const FORBIDDEN = reply(403, {
  message:
    'La sesión actual no tiene alcance para acceder a esta funcionalidad.',
  error: 'Forbidden',
  statusCode: 403,
});
const GATEWAY = (status) => reply(status, '<html>Bad Gateway</html>');

const EMAIL = 'qa@example.com';
const PASSWORD = 'Clave123!';
const NOW = 1_000_000;
const DOCUMENT = Object.freeze({
  idConsentimeinto: 'id-consentimiento',
  versionConsetimeinto: '2026-10',
  vigente: true,
  urlContenido: 'Documento de prueba.',
});
const ACCEPTED = Object.freeze({
  personalDataAccepted: true,
  consumptionHistoryAccepted: true,
});

const event = () => ({ preventDefault: vi.fn() });
const lastSet = (index) => hookStub.setters[index].mock.calls.at(-1)?.[0];

let backend;
let consoleError;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  backend = installFakeBackend();
  vi.stubGlobal('localStorage', createStorage());
  vi.stubGlobal('document', { getElementById: () => null });
  vi.stubGlobal('requestAnimationFrame', (callback) => callback());
  vi.stubEnv('VITE_TURNSTILE_SITE_KEY', '');
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.navigate.mockReset();
  mocks.auth = {
    login: vi.fn(),
    logout: vi.fn(),
    waitForSessionEnd: vi.fn().mockResolvedValue(undefined),
  };
  mocks.registration = {};
});

afterEach(() => {
  backend.restore();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Iniciar sesión', () => {
  const GENERIC =
    'No pudimos iniciar sesión. Verifica tu conexión e intenta nuevamente.';
  const INVALID =
    'Credenciales inválidas. Verifique su correo electrónico y contraseña.';

  async function submit(answer) {
    backend.routes = { [LOGIN]: answer };
    await renderDirect(() => useLoginPage(), {
      0: { email: EMAIL, password: PASSWORD },
      6: NOW,
    }).handleSubmit(event());

    expect(mocks.auth.login).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  }
  const captchaRequired = (before) =>
    lastSet(4)({ required: before, token: '', version: 1 }).required;

  it.each([
    [
      '401',
      reply(401, {
        message: INVALID,
        error: 'Unauthorized',
        statusCode: 401,
        captcha_requerido: false,
      }),
      INVALID,
      false,
    ],
    [
      '401 que pide captcha',
      reply(401, {
        message: INVALID,
        error: 'Unauthorized',
        statusCode: 401,
        captcha_requerido: true,
      }),
      INVALID,
      true,
    ],
    [
      '422 CAPTCHA_REQUERIDO',
      reply(422, {
        statusCode: 422,
        message: 'Complete la verificación para continuar.',
        codigo: 'CAPTCHA_REQUERIDO',
      }),
      'Complete la verificación para continuar.',
      true,
    ],
    [
      '422 CAPTCHA_INVALIDO',
      reply(422, {
        statusCode: 422,
        message: 'No fue posible validar la verificación. Intente nuevamente.',
        codigo: 'CAPTCHA_INVALIDO',
      }),
      'No fue posible validar la verificación. Intente nuevamente.',
      true,
    ],
    [
      '503 CAPTCHA_NO_DISPONIBLE',
      reply(503, {
        statusCode: 503,
        message:
          'No fue posible verificar su solicitud. Intente nuevamente más tarde.',
        codigo: 'CAPTCHA_NO_DISPONIBLE',
      }),
      'No fue posible verificar su solicitud. Intente nuevamente más tarde.',
      true,
    ],
  ])('%s muestra el mensaje del backend', async (_, answer, text, captcha) => {
    await submit(answer);

    expect(lastSet(2)).toBe(text);
    expect(captchaRequired(!captcha)).toBe(captcha);
    expect(hookStub.setters[5]).not.toHaveBeenCalled();
  });

  it.each([
    [
      '400',
      reply(400, {
        message: ['contrasena should not be empty'],
        error: 'Bad Request',
        statusCode: 400,
      }),
    ],
    ['500', INTERNAL],
    ['503 sin código', GATEWAY(503)],
    ['sin conexión', NETWORK_ERROR],
  ])('%s muestra el texto propio y no cambia el captcha', async (_, answer) => {
    await submit(answer);

    expect(lastSet(2)).toBe(GENERIC);
    expect(captchaRequired(true)).toBe(true);
    expect(captchaRequired(false)).toBe(false);
  });

  const TOO_MANY = {
    statusCode: 429,
    message: 'Demasiados intentos. Intente nuevamente en unos minutos.',
    codigo: 'DEMASIADOS_INTENTOS',
  };

  it.each([
    [
      'el dato del cuerpo, antes que la cabecera',
      reply(
        429,
        { ...TOO_MANY, reintentar_en_segundos: 900 },
        'Retry-After: 30',
      ),
      900,
    ],
    ['solo la cabecera', reply(429, TOO_MANY, 'Retry-After: 30'), 30],
  ])('429 inicia la cuenta atrás con %s', async (_, answer, seconds) => {
    await submit(answer);

    expect(lastSet(5)(new Map()).get(EMAIL)).toBe(NOW + seconds * 1000);
    expect(lastSet(2)).toBe('');
    expect(captchaRequired(true)).toBe(false);
  });

  it('429 sin plazo muestra el mensaje y no inicia la cuenta atrás', async () => {
    await submit(reply(429, TOO_MANY));

    expect(hookStub.setters[5]).not.toHaveBeenCalled();
    expect(lastSet(2)).toBe(
      'Demasiados intentos. Intente nuevamente en unos minutos.',
    );
  });
});

describe('Crear cuenta', () => {
  async function submit(answer) {
    backend.routes = { [VERIFY]: answer };
    mocks.registration = { account: null, saveAccount: vi.fn() };
    await renderDirect(() => useCreateAccountPage(), {
      0: { email: EMAIL, password: PASSWORD, confirmPassword: PASSWORD },
    }).handleSubmit(event());

    expect(mocks.registration.saveAccount).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  }

  it('409 muestra el mensaje del backend en el campo del correo', async () => {
    const message =
      'La dirección de correo ingresada ya se encuentra registrada. Por favor, utilice una dirección diferente o inicie sesión si ya tiene una cuenta.';
    await submit(
      reply(409, { statusCode: 409, message, codigo: 'CORREO_DUPLICADO' }),
    );

    expect(lastSet(1)({})).toEqual({ email: message });
    expect(lastSet(2)).toBe('');
  });

  it('409 sin mensaje usa el texto propio en el campo del correo', async () => {
    await submit(reply(409, {}));

    expect(lastSet(1)({})).toEqual({
      email:
        'Este correo ya está registrado. Inicia sesión o recupera tu contraseña.',
    });
  });

  it.each([
    [
      '422',
      reply(422, {
        statusCode: 422,
        message: 'No fue posible validar la verificación. Intente nuevamente.',
        codigo: 'CAPTCHA_INVALIDO',
      }),
      'No fue posible validar la verificación. Intente nuevamente.',
    ],
    [
      '503',
      reply(503, {
        statusCode: 503,
        message:
          'No fue posible verificar su solicitud. Intente nuevamente más tarde.',
        codigo: 'CAPTCHA_NO_DISPONIBLE',
      }),
      'No fue posible verificar su solicitud. Intente nuevamente más tarde.',
    ],
    [
      'sin conexión',
      NETWORK_ERROR,
      'No pudimos verificar tu solicitud. Revisa tu conexión e intenta nuevamente.',
    ],
  ])('%s muestra el aviso general', async (_, answer, text) => {
    await submit(answer);

    expect(lastSet(2)).toBe(text);
    expect(hookStub.setters[1]).not.toHaveBeenCalled();
  });
});

describe('Confirmar el registro', () => {
  const UNCERTAIN =
    'No pudimos confirmar si tu cuenta se creó. Antes de intentarlo de nuevo, intenta iniciar sesión con tu correo y contraseña.';
  const FALLBACK = 'No pudimos confirmar el registro. Intenta nuevamente.';
  const EXPIRED = 'La verificación venció. Vuelva a iniciar el registro.';

  async function submit(routes) {
    backend.routes = routes;
    mocks.registration = {
      account: { email: EMAIL, password: PASSWORD, paseRegistro: 'pase' },
      consent: { status: 'VIGENTE' },
      baseline: {
        age: '2000-01-01',
        educationalInstitution: 'Universidad',
        academicProgram: 'Programa',
        semester: '3',
        academicLevel: 'PREGRADO',
        city: 'Neiva',
        consumptionStartDate: '2024-01-01',
        consumptionReason: 'CURIOSIDAD',
        lastConsumptionDate: '2026-01-01',
        consumptionFrequency: '2',
      },
      modifiedFields: [],
      saveAccount: vi.fn(),
    };
    await renderDirect(() => useReviewPage()).handleConfirmation();

    // El POST no es idempotente: nunca se repite.
    expect(backend.count(CREATE)).toBe(1);
  }

  it.each([
    [
      '409',
      reply(409, {
        statusCode: 409,
        message:
          'La dirección de correo ingresada ya se encuentra registrada. Por favor, utilice una dirección diferente o inicie sesión si ya tiene una cuenta.',
        codigo: 'CORREO_DUPLICADO',
      }),
      'La dirección de correo ingresada ya se encuentra registrada. Por favor, utilice una dirección diferente o inicie sesión si ya tiene una cuenta.',
    ],
    [
      '400 de edad',
      reply(400, {
        statusCode: 400,
        error: 'Bad Request',
        message: 'El usuario debe tener al menos 18 años cumplidos.',
      }),
      'El usuario debe tener al menos 18 años cumplidos.',
    ],
    [
      '400 de validación con un solo mensaje',
      reply(400, {
        statusCode: 400,
        error: 'Bad Request',
        message: ['La fecha de nacimiento no puede ser futura.'],
      }),
      'La fecha de nacimiento no puede ser futura.',
    ],
    ['500', INTERNAL, 'Internal server error'],
    [
      '400 sin mensaje',
      reply(400, { statusCode: 400, error: 'Bad Request' }),
      FALLBACK,
    ],
    [
      '400 con un mensaje de solo espacios',
      reply(400, { statusCode: 400, message: '   ' }),
      FALLBACK,
    ],
  ])('%s muestra su texto y no crea la cuenta', async (_, answer, text) => {
    await submit({ [CREATE]: answer });

    expect(lastSet(0)).toBe(text);
    expect(backend.count(SESSION)).toBe(0);
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.registration.saveAccount).not.toHaveBeenCalled();
  });

  it.each([
    [
      '422 con mensaje',
      reply(422, {
        statusCode: 422,
        message: EXPIRED,
        codigo: 'PASE_REGISTRO_INVALIDO',
      }),
    ],
    ['422 sin mensaje', reply(422, { codigo: 'PASE_REGISTRO_INVALIDO' })],
    // Se decide solo por el código, no por el estado.
    [
      'otro estado con el mismo código',
      reply(400, { message: EXPIRED, codigo: 'PASE_REGISTRO_INVALIDO' }),
    ],
  ])('pase vencido, %s: vuelve a crear cuenta', async (_, answer) => {
    await submit({ [CREATE]: answer });

    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith('/registro/cuenta', {
      replace: true,
      state: { verificationExpired: EXPIRED },
    });
    expect(lastSet(0)).toBe('');
  });

  it.each([
    ['502', GATEWAY(502)],
    ['503', GATEWAY(503)],
    ['504', GATEWAY(504)],
    ['sin conexión', NETWORK_ERROR],
  ])('%s deja la creación incierta', async (_, answer) => {
    await submit({ [CREATE]: answer });

    expect(lastSet(0)).toBe(UNCERTAIN);
    expect(backend.count(SESSION)).toBe(0);
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it.each([
    ['401', NO_SESSION],
    ['sin conexión', NETWORK_ERROR],
  ])('cuenta creada y sesión con %s: no la da por fallida', async (_, answer) => {
    await submit({
      [CREATE]: reply(201, { correo_electronico: EMAIL }),
      [SESSION]: answer,
    });

    expect(lastSet(0)).toBe('');
    expect(mocks.auth.login).not.toHaveBeenCalled();
    expect(mocks.auth.logout).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith(
      '/registro/completado',
      { replace: true },
    );
  });
});

describe('Consentimiento', () => {
  async function load(answer) {
    backend.routes = { [CONSENT]: answer };
    renderDirect(() => useConsentPage());
    hookStub.effects.forEach((effect) => effect());
    await vi.waitFor(() => expect(lastSet(8)).toBe(false));
  }

  it.each([
    ['500', INTERNAL, 500],
    ['401', NO_SESSION, 401],
    ['sin conexión', NETWORK_ERROR, 'sin respuesta'],
  ])(
    '%s al cargar el documento: texto propio y solo el estado en consola',
    async (_, answer, status) => {
      await load(answer);

      expect(lastSet(2)).toBe(
        'No pudimos cargar el documento de consentimiento actual.',
      );
      expect(consoleError).toHaveBeenCalledExactlyOnceWith(
        'Error cargando el consentimiento. Estado HTTP:',
        status,
      );
    },
  );

  async function accept(routes) {
    backend.routes = routes;
    mocks.auth = {
      ...mocks.auth,
      user: { email: EMAIL },
      role: 'ESTUDIANTE',
      idUsuario: 'id-usuario',
      limiteInactividadMinutos: 15,
    };
    const { handleSubmit } = renderDirect(() => useConsentPage(), {
      0: ACCEPTED,
      7: DOCUMENT,
    });
    // Marca la página como montada, sin cargar el documento.
    hookStub.effects[0]();
    await handleSubmit(event());
  }

  it.each([
    [
      '400',
      reply(400, {
        statusCode: 400,
        message:
          'El consentimiento seleccionado no es válido o ya no está vigente.',
      }),
    ],
    ['401', NO_SESSION],
    ['403', FORBIDDEN],
    ['404', reply(404, { statusCode: 404, message: 'Usuario no encontrado' })],
    ['500', INTERNAL],
    ['sin conexión', NETWORK_ERROR],
  ])('%s al aceptar: texto propio y no avanza', async (_, answer) => {
    await accept({ [ACCEPT]: answer });

    expect(lastSet(2)).toBe(
      'No pudimos guardar el consentimiento. Intenta de nuevo.',
    );
    expect(backend.count(SESSION)).toBe(0);
    vi.runAllTimers();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('aceptado y sesión expirada (401): cierra la sesión local', async () => {
    await accept({ [ACCEPT]: reply(200, {}), [SESSION]: NO_SESSION });

    expect(mocks.auth.logout).toHaveBeenCalledTimes(1);
    expect(mocks.auth.login).not.toHaveBeenCalled();
    expect(lastSet(2)).toBe('');
  });

  it.each([
    ['500', INTERNAL],
    ['sin conexión', NETWORK_ERROR],
  ])('aceptado y sesión con %s: conserva la identidad', async (_, answer) => {
    await accept({ [ACCEPT]: reply(200, {}), [SESSION]: answer });

    expect(mocks.auth.logout).not.toHaveBeenCalled();
    expect(mocks.auth.login).toHaveBeenCalledExactlyOnceWith({
      email: EMAIL,
      role: 'ESTUDIANTE',
      estadoRegistro: null,
      idUsuario: 'id-usuario',
      alcance: null,
      limiteInactividadMinutos: 15,
    });
    expect(lastSet(2)).toBe('');
  });
});

describe('Reconsentimiento', () => {
  it.each([
    ['500', INTERNAL],
    ['sin conexión', NETWORK_ERROR],
    ['un documento no vigente', reply(200, { ...DOCUMENT, vigente: false })],
  ])('%s al cargar el documento: texto propio', async (_, answer) => {
    backend.routes = { [CONSENT]: answer };
    renderDirect(() => useReconsentPage());
    hookStub.effects.forEach((effect) => effect());
    await vi.waitFor(() => expect(lastSet(5)).toBe(false));

    expect(lastSet(6)).toBe(
      'No pudimos cargar el consentimiento vigente. Intenta nuevamente.',
    );
  });

  async function accept({ answer, consent = DOCUMENT, auth }) {
    backend.routes = { [ACCEPT]: answer };
    mocks.auth = {
      ...mocks.auth,
      user: { email: EMAIL },
      idUsuario: 'id-usuario',
      ...auth,
    };
    mocks.registration = {
      account: { email: EMAIL },
      renewConsent: vi.fn(),
    };
    await renderDirect(() => useReconsentPage(), {
      0: ACCEPTED,
      4: consent,
      5: false,
    }).handleSubmit(event());

    expect(mocks.registration.renewConsent).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  }

  it.each([
    [
      '400',
      reply(400, {
        statusCode: 400,
        message:
          'El consentimiento seleccionado no es válido o ya no está vigente.',
      }),
      'El consentimiento seleccionado no es válido o ya no está vigente.',
    ],
    [
      '401',
      NO_SESSION,
      'No existe una sesión activa. Por favor, inicie sesión nuevamente.',
    ],
    [
      '403',
      FORBIDDEN,
      'La sesión actual no tiene alcance para acceder a esta funcionalidad.',
    ],
    [
      '404',
      reply(404, { statusCode: 404, message: 'Usuario no encontrado' }),
      'Usuario no encontrado',
    ],
    ['500', INTERNAL, 'Internal server error'],
    [
      'sin conexión',
      NETWORK_ERROR,
      'No pudimos actualizar el consentimiento. Intenta nuevamente.',
    ],
  ])('%s al aceptar muestra su texto', async (_, answer, text) => {
    await accept({ answer });

    expect(lastSet(2)).toBe(text);
    expect(backend.count(ACCEPT)).toBe(1);
  });

  it.each([
    [
      'documento no vigente',
      { consent: { ...DOCUMENT, vigente: false } },
      'No se pudo obtener el documento de consentimiento vigente.',
    ],
    [
      'sesión sin identificar',
      { auth: { idUsuario: null } },
      'No pudimos identificar tu sesión. Vuelve a iniciar sesión.',
    ],
  ])('%s: conserva el texto local y no envía', async (_, options, text) => {
    await accept(options);

    expect(lastSet(2)).toBe(text);
    expect(backend.requests).toHaveLength(0);
  });
});

describe('Estadísticas del programa', () => {
  const GENERIC = 'No pudimos cargar las estadísticas. Intenta nuevamente.';

  function load(answer) {
    backend.routes = { [STATS]: answer };
    renderDirect(() => useProgramStats());
    return hookStub.effects[0]();
  }

  it.each([
    [
      '401',
      NO_SESSION,
      'Tu sesión expiró. Vuelve a iniciar sesión para consultar las estadísticas.',
    ],
    [
      '403',
      FORBIDDEN,
      'No tienes permisos para consultar las estadísticas del programa.',
    ],
    ['500', INTERNAL, GENERIC],
    ['sin conexión', NETWORK_ERROR, GENERIC],
    ['una respuesta inválida', reply(200, { estudiantesActivos: 1 }), GENERIC],
  ])('%s muestra su texto', async (_, answer, text) => {
    load(answer);
    await vi.waitFor(() => expect(lastSet(1)).toBe(false));

    expect(lastSet(2)).toBe(text);
    expect(lastSet(0)).toBeNull();
  });

  it('una consulta cancelada no muestra ningún error', async () => {
    const cancel = load(PENDING);
    await vi.waitFor(() => expect(backend.requests).toHaveLength(1));
    cancel();
    await vi.waitFor(() => expect(backend.cancelled).toBe(1));
    await vi.advanceTimersByTimeAsync(10);

    expect(hookStub.setters[2].mock.calls).toEqual([['']]);
    // Sigue «cargando»: el estado ya es de la consulta siguiente.
    expect(hookStub.setters[1].mock.calls).toEqual([[true]]);
  });
});

describe('Restablecer la contraseña', () => {
  it.each([
    [
      '400',
      reply(400, {
        statusCode: 400,
        message: 'El código de recuperación no es válido o ha expirado.',
      }),
      'El código de recuperación no es válido o ha expirado. Verifica el código e intenta nuevamente.',
    ],
    [
      '429',
      reply(429, { statusCode: 429, message: 'Too Many Requests' }),
      'Has realizado demasiados intentos. Intenta nuevamente más tarde.',
    ],
    [
      '500',
      INTERNAL,
      'No pudimos restablecer tu contraseña en este momento. Intenta nuevamente.',
    ],
    [
      'sin conexión',
      NETWORK_ERROR,
      'No pudimos restablecer tu contraseña en este momento. Intenta nuevamente.',
    ],
  ])('%s muestra su texto propio', async (_, answer, text) => {
    backend.routes = { [RESET]: answer };
    await renderDirect(() => useRecoverResetPage(), {
      0: {
        email: EMAIL,
        code: '123456',
        password: PASSWORD,
        confirmPassword: PASSWORD,
      },
    }).handleSubmit(event());

    expect(lastSet(2)).toBe(text);
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
