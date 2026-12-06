import modules from './feedbackModules.json';

// TEMPORAL (demos con psicología). Módulo y acciones evaluables según la
// ruta, en feedbackModules.json. Se recorre en orden: los prefijos más
// específicos van primero y '/' es el último (cubre todo lo demás).
const GENERAL = 'Navegación general / otro';

export const FEEDBACK_MODULES = Object.freeze(
  modules.map((entry) => Object.freeze(entry)),
);

function coincide(pathname, prefix) {
  if (prefix === '/') return true;
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function resolveFeedbackModule(pathname) {
  const encontrado = FEEDBACK_MODULES.find(({ prefix }) =>
    coincide(pathname, prefix),
  );

  return {
    modulo: encontrado.modulo,
    acciones: [...encontrado.acciones, GENERAL],
  };
}
