/*
 * Solo para pruebas. Ejecutor mínimo de hooks en Node (sin DOM): conserva
 * el estado entre renders, ejecuta los efectos cuando cambian sus
 * dependencias (con su limpieza) y vuelve a renderizar tras cada cambio de
 * estado. La prueba lo conecta con vi.mock('react') para useState y
 * useEffect.
 */
const MAX_RENDERS = 50;

export function createHookRuntime(hook) {
  const states = [];
  const effects = [];
  let stateIndex = 0;
  let effectIndex = 0;
  let pending = [];
  let dirty = false;
  let result;

  function useState(initial) {
    const i = stateIndex;
    stateIndex += 1;
    if (!(i in states)) {
      states[i] = typeof initial === 'function' ? initial() : initial;
    }
    const set = (value) => {
      const next = typeof value === 'function' ? value(states[i]) : value;
      if (!Object.is(next, states[i])) {
        states[i] = next;
        dirty = true;
      }
    };
    return [states[i], set];
  }

  function useEffect(effect, deps) {
    const i = effectIndex;
    effectIndex += 1;
    const previous = effects[i];
    const changed =
      !previous ||
      !deps ||
      deps.length !== previous.deps.length ||
      deps.some((dep, k) => !Object.is(dep, previous.deps[k]));
    if (changed) pending.push({ i, effect, deps: deps ?? [] });
  }

  function render() {
    for (let count = 0; count < MAX_RENDERS; count += 1) {
      stateIndex = 0;
      effectIndex = 0;
      pending = [];
      dirty = false;
      result = hook();
      for (const { i, effect, deps } of pending) {
        effects[i]?.cleanup?.();
        const cleanup = effect();
        effects[i] = { deps, cleanup };
      }
      if (!dirty) return result;
    }
    throw new Error('Demasiados renders seguidos.');
  }

  return {
    useState,
    useEffect,
    render,
    get current() {
      return result;
    },
    // Deja correr las promesas pendientes y renderiza los cambios.
    async flush(rounds = 10) {
      for (let n = 0; n < rounds; n += 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (dirty) render();
      }
      return result;
    },
    // Ejecuta una acción (un setter del hook) y renderiza.
    act(action) {
      action(result);
      if (dirty) render();
      return result;
    },
    // Solo ejecuta las limpiezas: un setter tardío sigue llegando, para
    // comprobar que el propio hook lo descarta.
    unmount() {
      for (const entry of effects) entry?.cleanup?.();
    },
  };
}
