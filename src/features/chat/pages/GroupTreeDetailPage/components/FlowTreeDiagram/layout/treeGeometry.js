// Geometría de las ramas: muestreo de trazados SVG y métricas de legibilidad
// (ramas que atraviesan hojas, cruces, tramos superpuestos y etiquetas que
// tapan hojas). La usan el enrutado (para ubicar etiquetas) y las pruebas.

const PASOS_CURVA = 24;

// Admite los comandos absolutos que produce el layout: M, L, Q y C.
export function muestrearTrazado(d) {
  const tokens = String(d ?? '').match(/[MLQC]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const puntos = [];
  let i = 0;
  let actual = null;
  const numero = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const comando = tokens[i++].toUpperCase();
    if (comando === 'M' || comando === 'L') {
      actual = { x: numero(), y: numero() };
      puntos.push(actual);
    } else if (comando === 'Q') {
      const c = { x: numero(), y: numero() };
      const fin = { x: numero(), y: numero() };
      const inicio = actual;
      for (let k = 1; k <= PASOS_CURVA; k += 1) {
        const t = k / PASOS_CURVA;
        const u = 1 - t;
        puntos.push({
          x: u * u * inicio.x + 2 * u * t * c.x + t * t * fin.x,
          y: u * u * inicio.y + 2 * u * t * c.y + t * t * fin.y,
        });
      }
      actual = fin;
    } else if (comando === 'C') {
      const c1 = { x: numero(), y: numero() };
      const c2 = { x: numero(), y: numero() };
      const fin = { x: numero(), y: numero() };
      const inicio = actual;
      for (let k = 1; k <= PASOS_CURVA; k += 1) {
        const t = k / PASOS_CURVA;
        const u = 1 - t;
        puntos.push({
          x:
            u ** 3 * inicio.x +
            3 * u * u * t * c1.x +
            3 * u * t * t * c2.x +
            t ** 3 * fin.x,
          y:
            u ** 3 * inicio.y +
            3 * u * u * t * c1.y +
            3 * u * t * t * c2.y +
            t ** 3 * fin.y,
        });
      }
      actual = fin;
    } else {
      break;
    }
  }
  return puntos;
}

// Tramos de longitud acotada: un segmento recto largo se subdivide para que
// las pruebas de cercanía no dependan de la forma del trazado.
export function densificar(puntos, paso = 4) {
  const salida = [];
  puntos.forEach((p, i) => {
    if (i === 0) {
      salida.push(p);
      return;
    }
    const a = puntos[i - 1];
    const largo = Math.hypot(p.x - a.x, p.y - a.y);
    const n = Math.max(1, Math.ceil(largo / paso));
    for (let k = 1; k <= n; k += 1) {
      salida.push({
        x: a.x + ((p.x - a.x) * k) / n,
        y: a.y + ((p.y - a.y) * k) / n,
      });
    }
  });
  return salida;
}

// Ancho aproximado de la etiqueta compacta (texto xs, máx. 110 px + relleno).
export function medidaEtiqueta(texto) {
  const largo = String(texto ?? '').length;
  return { ancho: Math.min(110, Math.ceil(largo * 6.4)) + 18, alto: 20 };
}

export function rectEtiqueta(arista) {
  const { ancho, alto } = medidaEtiqueta(arista.etiqueta);
  return { x: arista.lx - ancho / 2, y: arista.ly - alto / 2, ancho, alto };
}

export function rectsSeSolapan(a, b, margen = 0) {
  return (
    a.x < b.x + b.ancho + margen &&
    b.x < a.x + a.ancho + margen &&
    a.y < b.y + b.alto + margen &&
    b.y < a.y + a.alto + margen
  );
}

export function puntoDentro(p, r, margen = 0) {
  return (
    p.x > r.x - margen &&
    p.x < r.x + r.ancho + margen &&
    p.y > r.y - margen &&
    p.y < r.y + r.alto + margen
  );
}

function orientacion(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function interseccion(p1, p2, p3, p4) {
  const d1 = orientacion(p3, p4, p1);
  const d2 = orientacion(p3, p4, p2);
  const d3 = orientacion(p1, p2, p3);
  const d4 = orientacion(p1, p2, p4);
  if (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  ) {
    const t = d1 / (d1 - d2);
    return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t };
  }
  return null;
}

function caja(puntos) {
  const xs = puntos.map((p) => p.x);
  const ys = puntos.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, ancho: Math.max(...xs) - x, alto: Math.max(...ys) - y };
}

// Cruces entre dos ramas: intersecciones propias, sin contar las cercanas a
// los extremos (dos ramas que nacen o llegan a la misma hoja se tocan ahí).
export function crucesEntre(a, b, radioExtremos = 6) {
  if (!rectsSeSolapan(caja(a), caja(b), 1)) return 0;
  const extremos = [a[0], a[a.length - 1], b[0], b[b.length - 1]];
  const cruces = [];
  for (let i = 1; i < a.length; i += 1) {
    for (let j = 1; j < b.length; j += 1) {
      const p = interseccion(a[i - 1], a[i], b[j - 1], b[j]);
      if (!p) continue;
      if (
        extremos.some((e) => Math.hypot(e.x - p.x, e.y - p.y) < radioExtremos)
      )
        continue;
      if (cruces.some((c) => Math.hypot(c.x - p.x, c.y - p.y) < 3)) continue;
      cruces.push(p);
    }
  }
  return cruces.length;
}

// Longitud de `a` que corre pegada (a menos de `distancia`) a `b`.
export function tramoSuperpuesto(a, b, distancia = 2) {
  if (!rectsSeSolapan(caja(a), caja(b), distancia)) return 0;
  let largo = 0;
  for (let i = 1; i < a.length; i += 1) {
    const p = a[i];
    const cerca = b.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < distancia);
    if (cerca) largo += Math.hypot(p.x - a[i - 1].x, p.y - a[i - 1].y);
  }
  return largo;
}

/**
 * Métricas de legibilidad de un layout (`buildTreeLayout`).
 * @param {{ cajas: Array, aristas: Array }} layout
 * @param {{ ancho: number, alto: number }} medidaCaja
 */
export function medirLayout(layout, medidaCaja) {
  const rects = new Map(
    layout.cajas.map((c) => [
      c.nodo.id,
      { x: c.x, y: c.y, ancho: medidaCaja.ancho, alto: medidaCaja.alto },
    ]),
  );
  const trazos = layout.aristas.map((a) =>
    densificar(muestrearTrazado(a.d), 3),
  );

  // Rama que pasa por el interior (1 px hacia dentro) de una hoja, incluida
  // su propia hoja de origen o destino fuera de los extremos.
  const invasiones = [];
  layout.aristas.forEach((arista, i) => {
    const puntos = trazos[i].slice(1, -1);
    for (const [id, r] of rects) {
      const interior = {
        x: r.x + 1,
        y: r.y + 1,
        ancho: r.ancho - 2,
        alto: r.alto - 2,
      };
      if (puntos.some((p) => puntoDentro(p, interior))) {
        invasiones.push({ arista: arista.id, hoja: id });
      }
    }
  });

  let cruces = 0;
  const superpuestas = [];
  for (let i = 0; i < trazos.length; i += 1) {
    for (let j = i + 1; j < trazos.length; j += 1) {
      cruces += crucesEntre(trazos[i], trazos[j]);
      const largo = Math.min(
        tramoSuperpuesto(trazos[i], trazos[j]),
        tramoSuperpuesto(trazos[j], trazos[i]),
      );
      // Unos píxeles junto a una hoja compartida no cuentan como superposición.
      if (largo > 12) {
        superpuestas.push([
          layout.aristas[i].id,
          layout.aristas[j].id,
          Math.round(largo),
        ]);
      }
    }
  }

  const etiquetas = layout.aristas.map(rectEtiqueta);
  const etiquetasSobreHojas = etiquetas.filter((e) =>
    [...rects.values()].some((r) => rectsSeSolapan(e, r)),
  ).length;
  let etiquetasSolapadas = 0;
  for (let i = 0; i < etiquetas.length; i += 1) {
    for (let j = i + 1; j < etiquetas.length; j += 1) {
      if (rectsSeSolapan(etiquetas[i], etiquetas[j])) etiquetasSolapadas += 1;
    }
  }

  const longitud = trazos.reduce(
    (total, t) =>
      total +
      t
        .slice(1)
        .reduce((s, p, k) => s + Math.hypot(p.x - t[k].x, p.y - t[k].y), 0),
    0,
  );

  return {
    hojas: layout.cajas.length,
    ramas: layout.aristas.length,
    ramasQueAtraviesanHojas: new Set(invasiones.map((v) => v.arista)).size,
    invasiones,
    cruces,
    paresSuperpuestos: superpuestas.length,
    superpuestas,
    etiquetasSobreHojas,
    etiquetasSolapadas,
    longitudTotal: Math.round(longitud),
    area: Math.round(layout.ancho * layout.alto),
  };
}
