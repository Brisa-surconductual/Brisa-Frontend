import { describe, expect, it } from 'vitest';

import { conTextoDeNodo, textoDeContenido } from './contenidoNodo.js';

const PREGUNTA = { orden: 1, tipo: 'TEXTO', texto: 'Del 0 al 10…' };
const RECURSO = { orden: 2, tipo: 'RECURSO', idRecurso: 'r-1' };

describe('texto del contenido de un nodo', () => {
  it('lee el texto plano y el de los bloques', () => {
    expect(textoDeContenido({ texto: 'Hola' })).toBe('Hola');
    expect(textoDeContenido({ bloques: [PREGUNTA, RECURSO] })).toBe(
      'Del 0 al 10…',
    );
    expect(textoDeContenido({})).toBe('');
  });

  it('con bloques escribe en el bloque de texto y conserva el resto', () => {
    const contenido = {
      bloques: [PREGUNTA, RECURSO],
      variable: { codigo: 'X' },
    };

    expect(conTextoDeNodo(contenido, 'Nuevo')).toEqual({
      bloques: [{ ...PREGUNTA, texto: 'Nuevo' }, RECURSO],
      variable: { codigo: 'X' },
    });
    expect(contenido.bloques[0].texto).toBe('Del 0 al 10…');
  });

  it('con solo recursos agrega un bloque de texto', () => {
    expect(conTextoDeNodo({ bloques: [RECURSO] }, 'Nuevo').bloques).toEqual([
      RECURSO,
      { orden: 3, tipo: 'TEXTO', texto: 'Nuevo' },
    ]);
  });

  it('sin bloques usa el texto plano', () => {
    expect(conTextoDeNodo({ texto: 'Hola' }, 'Nuevo')).toEqual({
      texto: 'Nuevo',
    });
  });
});
