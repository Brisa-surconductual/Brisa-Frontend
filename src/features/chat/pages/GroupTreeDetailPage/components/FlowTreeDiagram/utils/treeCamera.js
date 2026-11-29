// RF-25 · Cámara del "Flujo del árbol": cálculos puros (sin DOM) para
// encuadrar, acercar y desplazar el lienzo. La cámara es una traslación
// (x, y, en píxeles de pantalla) más una escala, aplicada con
// `transform: translate(x, y) scale(escala)` y origen en la esquina superior
// izquierda del contenido. Las coordenadas del contenido son las de
// `buildTreeLayout`, que no se tocan.

export const ESCALA_MIN = 0.25;
export const ESCALA_MAX = 2;
export const PASO_ZOOM = 1.25;
// Aire alrededor del árbol al encuadrarlo.
export const MARGEN_ENCUADRE = 32;
// Escala al presentar una hoja: acerca sin pixelar el texto.
export const ESCALA_PRESENTACION = 1.15;
// Cuánto del contenido debe quedar siempre a la vista al desplazar.
export const VISIBLE_MINIMO = 64;

export const CAMARA_INICIAL = Object.freeze({ x: 0, y: 0, escala: 1 });

const finito = (valor, respaldo) =>
  typeof valor === 'number' && Number.isFinite(valor) ? valor : respaldo;

const medidaValida = (medida) =>
  Boolean(medida) && finito(medida.ancho, 0) > 0 && finito(medida.alto, 0) > 0;

// Escala dentro de [ESCALA_MIN, ESCALA_MAX]; un valor inválido vuelve a 1.
export function limitarEscala(escala) {
  if (typeof escala !== 'number' || !Number.isFinite(escala) || escala <= 0) {
    return 1;
  }
  return Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, escala));
}

// Cámara siempre utilizable: números finitos y escala dentro de límites.
export function normalizarCamara(camara) {
  return {
    x: finito(camara?.x, 0),
    y: finito(camara?.y, 0),
    escala: limitarEscala(camara?.escala),
  };
}

// Mantiene al menos VISIBLE_MINIMO píxeles del contenido dentro del
// viewport en cada eje, para que el árbol no se pierda fuera de alcance.
export function limitarDesplazamiento(camara, contenido, viewport) {
  const actual = normalizarCamara(camara);
  if (!medidaValida(contenido) || !medidaValida(viewport)) return actual;

  const anchoEscalado = contenido.ancho * actual.escala;
  const altoEscalado = contenido.alto * actual.escala;
  const visibleX = Math.min(VISIBLE_MINIMO, anchoEscalado, viewport.ancho);
  const visibleY = Math.min(VISIBLE_MINIMO, altoEscalado, viewport.alto);

  return {
    escala: actual.escala,
    x: Math.min(
      viewport.ancho - visibleX,
      Math.max(visibleX - anchoEscalado, actual.x),
    ),
    y: Math.min(
      viewport.alto - visibleY,
      Math.max(visibleY - altoEscalado, actual.y),
    ),
  };
}

// Encuadre general: todo el árbol visible y centrado. No agranda un árbol
// pequeño por encima de 1 (el texto se vería desproporcionado).
export function encuadrarTodo(contenido, viewport) {
  if (!medidaValida(contenido) || !medidaValida(viewport)) {
    return { ...CAMARA_INICIAL };
  }
  const disponibleX = Math.max(viewport.ancho - MARGEN_ENCUADRE * 2, 1);
  const disponibleY = Math.max(viewport.alto - MARGEN_ENCUADRE * 2, 1);
  const escala = limitarEscala(
    Math.min(disponibleX / contenido.ancho, disponibleY / contenido.alto, 1),
  );

  return {
    escala,
    x: (viewport.ancho - contenido.ancho * escala) / 2,
    // Con un árbol más alto que el viewport (escala mínima), la raíz queda
    // arriba en vez de centrada: es donde empieza la lectura.
    y: Math.max(MARGEN_ENCUADRE, (viewport.alto - contenido.alto * escala) / 2),
  };
}

// Centra una caja (coordenadas del layout) en el viewport con la escala dada.
export function encuadrarCaja(caja, viewport, escala = ESCALA_PRESENTACION) {
  if (!caja || !medidaValida(viewport)) return { ...CAMARA_INICIAL };
  const s = limitarEscala(escala);
  const centroX = finito(caja.x, 0) + finito(caja.ancho, 0) / 2;
  const centroY = finito(caja.y, 0) + finito(caja.alto, 0) / 2;
  return {
    escala: s,
    x: viewport.ancho / 2 - centroX * s,
    y: viewport.alto / 2 - centroY * s,
  };
}

// Zoom alrededor de un punto del viewport (por defecto su centro): ese
// punto sigue mostrando lo mismo antes y después.
export function zoomEn(camara, factor, viewport, punto) {
  const actual = normalizarCamara(camara);
  const escala = limitarEscala(actual.escala * finito(factor, 1));
  const px = finito(punto?.x, finito(viewport?.ancho, 0) / 2);
  const py = finito(punto?.y, finito(viewport?.alto, 0) / 2);
  const relacion = escala / actual.escala;

  return {
    escala,
    x: px - (px - actual.x) * relacion,
    y: py - (py - actual.y) * relacion,
  };
}

// Desplazamiento mínimo para que una caja quede dentro del viewport (con
// margen), sin cambiar la escala. Si ya se ve, la cámara no se mueve: así
// recorrer las hojas con Tab no hace saltar el lienzo sin necesidad.
export function asegurarVisible(camara, caja, viewport, margen = 24) {
  const actual = normalizarCamara(camara);
  if (!caja || !medidaValida(viewport)) return actual;

  const izquierda = actual.x + caja.x * actual.escala;
  const arriba = actual.y + caja.y * actual.escala;
  const derecha = izquierda + caja.ancho * actual.escala;
  const abajo = arriba + caja.alto * actual.escala;

  let dx = 0;
  if (izquierda < margen) dx = margen - izquierda;
  else if (derecha > viewport.ancho - margen)
    dx = viewport.ancho - margen - derecha;

  let dy = 0;
  if (arriba < margen) dy = margen - arriba;
  else if (abajo > viewport.alto - margen) dy = viewport.alto - margen - abajo;

  return { ...actual, x: actual.x + dx, y: actual.y + dy };
}

// Un arrastre por debajo de este umbral sigue siendo un clic.
export const UMBRAL_ARRASTRE = 5;

export function superaUmbralArrastre(inicio, punto) {
  return (
    Math.hypot(
      finito(punto?.x, 0) - finito(inicio?.x, 0),
      finito(punto?.y, 0) - finito(inicio?.y, 0),
    ) > UMBRAL_ARRASTRE
  );
}
