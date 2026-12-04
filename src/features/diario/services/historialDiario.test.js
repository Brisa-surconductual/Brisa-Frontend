import { describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { TEXTO_HISTORIAL } from '../types/diario.js';

import { ACCION_ERROR } from './entradaDiario.js';
import {
  ESTADO_LISTA,
  estadoDeLista,
  fechasCompletas,
  formatearFechaHoraBogota,
  normalizeHistorial,
  paginacion,
  rangoInvalido,
  vistaDeErrorHistorial,
} from './historialDiario.js';

// Zona distinta de Bogotá: sin `timeZone` en el formato, la prueba falla.
vi.hoisted(() => {
  globalThis.process.env.TZ = 'Asia/Tokyo';
});

const rango = (fechaInicio, fechaFin) => ({ fechaInicio, fechaFin });

describe('fechas de los filtros', () => {
  it('un año a medio teclear no está completo ni es un rango inválido', () => {
    for (const parcial of ['0002-11-28', '0020-11-28', '0202-11-28']) {
      expect(fechasCompletas(rango(parcial, ''))).toBe(false);
      expect(rangoInvalido(rango('2026-11-01', parcial))).toBe(false);
    }
    expect(fechasCompletas(rango('', '2026-11-28'))).toBe(true);
  });

  it('es inválido solo si el inicio es posterior al fin', () => {
    expect(rangoInvalido(rango('2026-11-29', '2026-11-28'))).toBe(true);
    expect(rangoInvalido(rango('2026-11-28', '2026-11-28'))).toBe(false);
    expect(rangoInvalido(rango('2026-11-29', ''))).toBe(false);
  });
});

describe('formatearFechaHoraBogota', () => {
  it('la frontera de medianoche cae en días distintos', () => {
    const antes = formatearFechaHoraBogota('2026-11-29T04:30:00.000Z');
    const despues = formatearFechaHoraBogota('2026-11-29T05:10:00.000Z');

    expect(antes).toContain('28 de noviembre');
    expect(antes).toContain('11:30');
    expect(despues).toContain('29 de noviembre');
    expect(despues).toContain('12:10');
  });

  it('una marca inválida no se interpreta', () => {
    expect(formatearFechaHoraBogota('no es fecha')).toBe('');
  });
});

describe('respuesta, paginación y estado de la lista', () => {
  it('normaliza la entrada y conserva la etiqueta recibida', () => {
    const { items } = normalizeHistorial({
      items: [
        {
          id_entrada: 'e1',
          contenido_texto: 'Entrada ficticia',
          estado_emocional: { codigo_estado: 'ANSIOSO', etiqueta: 'Antigua' },
          nivel_deseo_consumo: null,
          deseo_no_seguro: true,
          fecha_hora_registro: '2026-11-29T04:30:00.000Z',
        },
      ],
      total: 1,
      offset: 0,
      limit: 20,
    });

    expect(items[0]).toMatchObject({
      etiquetaEstado: 'Antigua',
      nivel: null,
      noSeguro: true,
    });
  });

  it('sin items, total, offset o limit válidos es un fallo de carga', () => {
    for (const data of [
      null,
      { items: [], total: 0, offset: 0 },
      { items: [], total: 0, offset: 0, limit: 0 },
      { total: 0, offset: 0, limit: 20 },
    ]) {
      expect(() => normalizeHistorial(data)).toThrow();
    }
  });

  it('calcula página X de Y y los extremos', () => {
    expect(paginacion({ total: 25, offset: 0, limit: 20 })).toMatchObject({
      actual: 1,
      totalPaginas: 2,
      hayAnterior: false,
      haySiguiente: true,
    });
    expect(paginacion({ total: 25, offset: 20, limit: 20 })).toMatchObject({
      actual: 2,
      hayAnterior: true,
      haySiguiente: false,
    });
  });

  it('distingue lista, vacío, sin resultados y fuera de rango', () => {
    expect(estadoDeLista({ items: [{}], total: 1 }, false)).toBe(
      ESTADO_LISTA.LISTA,
    );
    expect(estadoDeLista({ items: [], total: 0 }, false)).toBe(
      ESTADO_LISTA.VACIO,
    );
    expect(estadoDeLista({ items: [], total: 0 }, true)).toBe(
      ESTADO_LISTA.SIN_RESULTADOS,
    );
    expect(estadoDeLista({ items: [], total: 5 }, true)).toBe(
      ESTADO_LISTA.FUERA_DE_RANGO,
    );
  });
});

describe('vistaDeErrorHistorial', () => {
  const http = (status, data) =>
    vistaDeErrorHistorial(toApiError({ response: { status, data } }));

  it('con codigo muestra el mensaje del backend', () => {
    for (const [status, codigo] of [
      [400, 'DIARIO_CONSULTA_INVALIDA'],
      [403, 'DIARIO_ACCESO_NO_PERMITIDO'],
    ]) {
      expect(http(status, { codigo, mensaje: 'Del backend.' })).toMatchObject({
        accion: null,
        error: { mensaje: 'Del backend.' },
      });
    }
  });

  it('sin codigo o sin respuesta usa el texto de RF-47', () => {
    const sinCodigo = http(500, {
      statusCode: 500,
      message: 'Internal server error',
    });
    const sinRespuesta = vistaDeErrorHistorial(toApiError(new Error('red')));

    for (const vista of [sinCodigo, sinRespuesta]) {
      expect(vista.error.mensaje).toBe(TEXTO_HISTORIAL.FALLO_CARGA);
      expect(vista.error.reintentable).toBe(true);
    }
  });

  it('401 pide iniciar sesión', () => {
    expect(http(401, {}).accion).toBe(ACCION_ERROR.LOGIN);
  });
});
