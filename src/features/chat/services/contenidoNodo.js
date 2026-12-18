/*
 * RF-25/RF-26: el contenido de un nodo guarda su texto en `texto` o en
 * `bloques` (esquema v1). Con `bloques`, el backend presenta solo estos: el
 * editor debe leer y escribir ahí o el estudiante seguiría viendo el anterior.
 */
const indiceTexto = (bloques) =>
  bloques.findIndex((bloque) => typeof bloque?.texto === 'string');

export function textoDeContenido(contenido) {
  if (Array.isArray(contenido?.bloques)) {
    return contenido.bloques[indiceTexto(contenido.bloques)]?.texto ?? '';
  }

  return typeof contenido?.texto === 'string' ? contenido.texto : '';
}

export function conTextoDeNodo(contenido, texto) {
  const { bloques } = contenido;
  if (!Array.isArray(bloques)) return { ...contenido, texto };

  const indice = indiceTexto(bloques);
  if (indice === -1) {
    const orden = Math.max(0, ...bloques.map((b) => b?.orden ?? 0)) + 1;
    return {
      ...contenido,
      bloques: [...bloques, { orden, tipo: 'TEXTO', texto }],
    };
  }

  return {
    ...contenido,
    bloques: bloques.map((bloque, i) =>
      i === indice ? { ...bloque, texto } : bloque,
    ),
  };
}
