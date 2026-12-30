// `codigo` de los errores del módulo de usuarios del backend con los que el
// frontend decide. Los demás se muestran con su mensaje.
export const USERS_ERROR_CODE = Object.freeze({
  CAPTCHA_REQUIRED: 'CAPTCHA_REQUERIDO',
  CAPTCHA_INVALID: 'CAPTCHA_INVALIDO',
  CAPTCHA_UNAVAILABLE: 'CAPTCHA_NO_DISPONIBLE',
  REGISTRATION_PASS_INVALID: 'PASE_REGISTRO_INVALIDO',
});
