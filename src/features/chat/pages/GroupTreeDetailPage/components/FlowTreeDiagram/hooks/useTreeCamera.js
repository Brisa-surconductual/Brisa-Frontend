import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useMotionValue } from 'motion/react';

import {
  asegurarVisible as calcularVisible,
  encuadrarCaja,
  encuadrarTodo,
  ESCALA_MAX,
  ESCALA_MIN,
  ESCALA_PRESENTACION,
  limitarDesplazamiento,
  PASO_ZOOM,
  superaUmbralArrastre,
  zoomEn,
} from '../utils/treeCamera.js';

const TRANSICION_CAMARA = Object.freeze({
  duration: 0.45,
  ease: [0.22, 0.8, 0.2, 1],
});

/*
 * RF-25 · Cámara del lienzo del árbol. Traslación y escala viven en
 * MotionValues: arrastrar solo llama a `.set()` (sin renders de React) y
 * encuadrar o hacer zoom anima transform con `motion`. Con movimiento
 * reducido, todo cambio es instantáneo. La rueda del ratón y el teclado no
 * se interceptan: la página se sigue desplazando con normalidad.
 *
 * El arrastre empieza solo al superar UMBRAL_ARRASTRE: hasta entonces no se
 * captura el puntero, así que un clic corto sigue llegando a la hoja; tras
 * un arrastre real, el clic resultante se descarta (no selecciona nada).
 */
export function useTreeCamera({ contenido, reducirMovimiento = false }) {
  const viewportRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const escalaMv = useMotionValue(1);
  // Escala en estado solo para habilitar o no Acercar/Alejar.
  const [escala, setEscala] = useState(1);

  const viewport = useRef({ ancho: 0, alto: 0 });
  const contenidoRef = useRef(contenido);
  const reducirRef = useRef(reducirMovimiento);
  // Qué se encuadró por última vez, para reencuadrar al redimensionar:
  // 'todo', una caja, o null si el usuario movió la cámara a mano.
  const objetivo = useRef('todo');
  const animaciones = useRef([]);
  const arrastre = useRef(null);
  const descartarClic = useRef(false);

  useEffect(() => {
    contenidoRef.current = contenido;
    reducirRef.current = reducirMovimiento;
  });

  const detener = useCallback(() => {
    animaciones.current.forEach((animacion) => animacion.stop());
    animaciones.current = [];
  }, []);

  const aplicar = useCallback(
    (camara, { animar = true } = {}) => {
      const destino = limitarDesplazamiento(
        camara,
        contenidoRef.current,
        viewport.current,
      );
      detener();
      setEscala(destino.escala);
      if (!animar || reducirRef.current) {
        x.set(destino.x);
        y.set(destino.y);
        escalaMv.set(destino.escala);
        return;
      }
      animaciones.current = [
        animate(x, destino.x, TRANSICION_CAMARA),
        animate(y, destino.y, TRANSICION_CAMARA),
        animate(escalaMv, destino.escala, TRANSICION_CAMARA),
      ];
    },
    [detener, x, y, escalaMv],
  );

  const actual = useCallback(
    () => ({ x: x.get(), y: y.get(), escala: escalaMv.get() }),
    [x, y, escalaMv],
  );

  const encuadrar = useCallback(
    (opciones) => {
      objetivo.current = 'todo';
      aplicar(encuadrarTodo(contenidoRef.current, viewport.current), opciones);
    },
    [aplicar],
  );

  const centrarEn = useCallback(
    (caja, opciones) => {
      if (!caja) return;
      objetivo.current = caja;
      aplicar(
        encuadrarCaja(caja, viewport.current, ESCALA_PRESENTACION),
        opciones,
      );
    },
    [aplicar],
  );

  const zoom = useCallback(
    (factor) => {
      objetivo.current = null;
      aplicar(zoomEn(actual(), factor, viewport.current));
    },
    [aplicar, actual],
  );

  // Teclado: una hoja enfocada fuera de la vista se desplaza a la vista.
  const mostrarCaja = useCallback(
    (caja) => {
      if (!caja || arrastre.current?.activo) return;
      const antes = actual();
      const despues = calcularVisible(antes, caja, viewport.current);
      if (despues.x !== antes.x || despues.y !== antes.y) {
        objetivo.current = null;
        aplicar(despues);
      }
    },
    [aplicar, actual],
  );

  // Medidas del viewport: el primer tamaño útil encuadra sin animar; los
  // siguientes reencuadran lo último encuadrado (o solo acotan).
  useEffect(() => {
    const elemento = viewportRef.current;
    if (!elemento || typeof ResizeObserver === 'undefined') return undefined;

    const medir = () => {
      const { width, height } = elemento.getBoundingClientRect();
      if (width <= 0 || height <= 0) return; // oculto (vista de lista)
      const primeraVez = viewport.current.ancho <= 0;
      viewport.current = { ancho: width, alto: height };
      if (primeraVez || objetivo.current === 'todo') {
        encuadrar({ animar: false });
      } else if (objetivo.current) {
        centrarEn(objetivo.current, { animar: false });
      } else {
        aplicar(actual(), { animar: false });
      }
    };

    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [encuadrar, centrarEn, aplicar, actual]);

  // Árbol nuevo (otra forma o tamaño): vuelve al encuadre general.
  useEffect(() => {
    if (viewport.current.ancho > 0) encuadrar({ animar: false });
  }, [contenido.ancho, contenido.alto, encuadrar]);

  useEffect(() => detener, [detener]);

  const manejadores = {
    onPointerDown(evento) {
      if (evento.button !== 0) return;
      descartarClic.current = false;
      arrastre.current = {
        id: evento.pointerId,
        inicio: { x: evento.clientX, y: evento.clientY },
        camara: actual(),
        activo: false,
      };
    },
    onPointerMove(evento) {
      const estado = arrastre.current;
      if (!estado || estado.id !== evento.pointerId) return;
      const punto = { x: evento.clientX, y: evento.clientY };
      if (!estado.activo) {
        if (!superaUmbralArrastre(estado.inicio, punto)) return;
        estado.activo = true;
        objetivo.current = null;
        detener();
        evento.currentTarget.setPointerCapture?.(evento.pointerId);
      }
      x.set(estado.camara.x + punto.x - estado.inicio.x);
      y.set(estado.camara.y + punto.y - estado.inicio.y);
    },
    onPointerUp(evento) {
      const estado = arrastre.current;
      arrastre.current = null;
      if (!estado?.activo) return;
      descartarClic.current = true;
      evento.currentTarget.releasePointerCapture?.(evento.pointerId);
      aplicar(actual()); // vuelve dentro de los límites
    },
    onPointerCancel() {
      if (arrastre.current?.activo) aplicar(actual());
      arrastre.current = null;
    },
    // El clic que cierra un arrastre no selecciona ninguna hoja.
    onClickCapture(evento) {
      if (!descartarClic.current) return;
      descartarClic.current = false;
      evento.stopPropagation();
      evento.preventDefault();
    },
  };

  return {
    viewportRef,
    estilo: { x, y, scale: escalaMv },
    escala,
    puedeAcercar: escala < ESCALA_MAX - 1e-6,
    puedeAlejar: escala > ESCALA_MIN + 1e-6,
    acercar: () => zoom(PASO_ZOOM),
    alejar: () => zoom(1 / PASO_ZOOM),
    encuadrar,
    centrarEn,
    mostrarCaja,
    manejadores,
  };
}
