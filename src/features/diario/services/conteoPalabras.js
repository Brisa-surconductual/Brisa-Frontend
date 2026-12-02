// RF-45: palabra = letras o dígitos Unicode, con guion o apóstrofe interno,
// sobre texto en NFC. Misma gramática que diario.contar_palabras en la BD;
// el conteo del servidor es la fuente de verdad.
const PALABRA = /[\p{L}\p{Nd}]+(?:['’-][\p{L}\p{Nd}]+)*/gu;

export function contarPalabras(texto) {
  const normalizado = String(texto ?? '').normalize('NFC');

  return normalizado.match(PALABRA)?.length ?? 0;
}

// RF-45: al llegar al límite no entran palabras nuevas (teclado ni pegado),
// pero editar lo escrito sigue permitido: el cambio se acepta si cabe en el
// límite o si no aumenta el conteo anterior.
export function aceptaCambio(anterior, nuevo, limite) {
  const palabrasNuevas = contarPalabras(nuevo);

  return palabrasNuevas <= limite || palabrasNuevas <= contarPalabras(anterior);
}
