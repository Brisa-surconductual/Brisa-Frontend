// D5 (criterio 9): un segundo clic antes del repintado no debe disparar otra
// petición. El estado de React no alcanza; la marca se pone de forma
// síncrona antes de invocar y se libera al terminar, con éxito o error.
export function crearEnvioUnico() {
  let ocupado = false;

  return {
    async intentar(enviar) {
      if (ocupado) return undefined;
      ocupado = true;

      try {
        return await enviar();
      } finally {
        ocupado = false;
      }
    },
  };
}
