import { describe, expect, it } from 'vitest';

import {
  asegurarVisible,
  encuadrarCaja,
  encuadrarTodo,
  ESCALA_MAX,
  ESCALA_MIN,
  ESCALA_PRESENTACION,
  limitarDesplazamiento,
  limitarEscala,
  MARGEN_ENCUADRE,
  normalizarCamara,
  superaUmbralArrastre,
  VISIBLE_MINIMO,
  zoomEn,
} from './treeCamera.js';

const VIEWPORT = Object.freeze({ ancho: 800, alto: 600 });

describe('treeCamera · límites y valores inválidos', () => {
  it.each([
    [0.01, ESCALA_MIN],
    [9, ESCALA_MAX],
    [1.3, 1.3],
    [0, 1],
    [-2, 1],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
    ['2', 1],
    [undefined, 1],
  ])('limitarEscala(%s) → %s', (entrada, esperado) =>
    expect(limitarEscala(entrada)).toBe(esperado),
  );

  it('normalizar repara coordenadas no finitas', () =>
    expect(
      normalizarCamara({ x: Number.NaN, y: Infinity, escala: 50 }),
    ).toEqual({
      x: 0,
      y: 0,
      escala: ESCALA_MAX,
    }));

  it('el desplazamiento deja siempre parte del árbol a la vista', () => {
    const contenido = { ancho: 2000, alto: 1500 };
    const lejos = limitarDesplazamiento(
      { x: 99999, y: -99999, escala: 1 },
      contenido,
      VIEWPORT,
    );

    expect(lejos.x).toBe(VIEWPORT.ancho - VISIBLE_MINIMO);
    expect(lejos.y).toBe(VISIBLE_MINIMO - contenido.alto);
  });

  it('un desplazamiento razonable no se toca', () => {
    const camara = { x: -100, y: -50, escala: 1 };
    expect(
      limitarDesplazamiento(camara, { ancho: 2000, alto: 1500 }, VIEWPORT),
    ).toEqual(camara);
  });

  it('sin medidas útiles no inventa límites', () => {
    const camara = { x: 5, y: 6, escala: 1 };
    expect(
      limitarDesplazamiento(camara, { ancho: 0, alto: 0 }, VIEWPORT),
    ).toEqual(camara);
    expect(
      limitarDesplazamiento(camara, { ancho: 10, alto: 10 }, null),
    ).toEqual(camara);
  });
});

describe('treeCamera · encuadre', () => {
  it('un árbol pequeño queda centrado sin agrandarse por encima de 1', () => {
    const camara = encuadrarTodo({ ancho: 200, alto: 100 }, VIEWPORT);
    expect(camara).toEqual({ escala: 1, x: 300, y: 250 });
  });

  it('un árbol grande se reduce para caber con margen', () => {
    const contenido = { ancho: 1536, alto: 600 };
    const camara = encuadrarTodo(contenido, VIEWPORT);

    expect(camara.escala).toBeCloseTo((800 - MARGEN_ENCUADRE * 2) / 1536);
    expect(camara.x + contenido.ancho * camara.escala).toBeCloseTo(
      800 - MARGEN_ENCUADRE,
    );
  });

  it('un árbol enorme se queda en la escala mínima con la raíz arriba', () => {
    const camara = encuadrarTodo({ ancho: 9000, alto: 9000 }, VIEWPORT);
    expect(camara.escala).toBe(ESCALA_MIN);
    expect(camara.y).toBe(MARGEN_ENCUADRE);
  });

  it('sin viewport medido vuelve a la cámara inicial', () =>
    expect(
      encuadrarTodo({ ancho: 100, alto: 100 }, { ancho: 0, alto: 0 }),
    ).toEqual({
      x: 0,
      y: 0,
      escala: 1,
    }));

  it('encuadrar una caja la deja en el centro y acercada', () => {
    const caja = { x: 440, y: 312, ancho: 184, alto: 68 };
    const camara = encuadrarCaja(caja, VIEWPORT);
    const centroX = camara.x + (caja.x + caja.ancho / 2) * camara.escala;
    const centroY = camara.y + (caja.y + caja.alto / 2) * camara.escala;

    expect(camara.escala).toBe(ESCALA_PRESENTACION);
    expect(centroX).toBeCloseTo(400);
    expect(centroY).toBeCloseTo(300);
  });
});

describe('treeCamera · zoom y visibilidad', () => {
  it('el zoom conserva el punto bajo el centro del viewport', () => {
    const antes = { x: -120, y: 40, escala: 1 };
    const despues = zoomEn(antes, 1.25, VIEWPORT);
    const contenidoEnCentro = (camara) => ({
      x: (400 - camara.x) / camara.escala,
      y: (300 - camara.y) / camara.escala,
    });

    expect(despues.escala).toBe(1.25);
    expect(contenidoEnCentro(despues).x).toBeCloseTo(
      contenidoEnCentro(antes).x,
    );
    expect(contenidoEnCentro(despues).y).toBeCloseTo(
      contenidoEnCentro(antes).y,
    );
  });

  it('el zoom respeta los límites y un factor inválido no cambia la escala', () => {
    expect(
      zoomEn({ x: 0, y: 0, escala: ESCALA_MAX }, 1.25, VIEWPORT).escala,
    ).toBe(ESCALA_MAX);
    expect(
      zoomEn({ x: 0, y: 0, escala: ESCALA_MIN }, 0.5, VIEWPORT).escala,
    ).toBe(ESCALA_MIN);
    expect(zoomEn({ x: 0, y: 0, escala: 1 }, Number.NaN, VIEWPORT).escala).toBe(
      1,
    );
  });

  it('una caja ya visible no mueve la cámara', () => {
    const camara = { x: 0, y: 0, escala: 1 };
    expect(
      asegurarVisible(
        camara,
        { x: 100, y: 100, ancho: 184, alto: 68 },
        VIEWPORT,
      ),
    ).toEqual(camara);
  });

  it('una caja fuera de la vista se trae con el desplazamiento mínimo', () => {
    const camara = asegurarVisible(
      { x: 0, y: 0, escala: 1 },
      { x: 1000, y: 700, ancho: 184, alto: 68 },
      VIEWPORT,
      24,
    );
    expect(camara).toEqual({
      x: 800 - 24 - 1184,
      y: 600 - 24 - 768,
      escala: 1,
    });
  });

  it('el arrastre solo empieza al superar el umbral', () => {
    expect(superaUmbralArrastre({ x: 10, y: 10 }, { x: 13, y: 13 })).toBe(
      false,
    );
    expect(superaUmbralArrastre({ x: 10, y: 10 }, { x: 18, y: 10 })).toBe(true);
  });
});
