import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { toApiError } from '@/shared/utils/apiError.js';

import { ASSIGNED_SCHEDULE_STATUS as S } from '../../types/administrativePauseErrors.js';
import { AssignedScheduleCard } from './AssignedScheduleCard.jsx';

const ACTIVE = Object.freeze({
  tieneCronograma: true,
  nombre: 'Cohorte 2027-1',
  estado: 'ACTIVO',
  fechaInicio: '2027-02-01T05:00:00.000Z',
  fechaFin: '2027-05-30T05:00:00.000Z',
  puedeRegistrarPausa: true,
  motivoNoDisponible: null,
  mensajeNoDisponible: null,
});

const render = (props) => renderToStaticMarkup(<AssignedScheduleCard {...props} />);

describe('AssignedScheduleCard (RF-22B)', () => {
  it('no muestra nada sin participante', () => {
    expect(render({ status: S.IDLE })).toBe('');
  });

  it('anuncia la consulta en curso', () => {
    const html = render({ status: S.LOADING });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/role="status"[^>]*>Consultando el cronograma del participante…/);
  });

  it('CA-F1 muestra nombre, estado con texto y fechas de inicio y fin', () => {
    const html = render({ status: S.READY, schedule: ACTIVE });

    expect(html).toContain('Cronograma asignado');
    expect(html).toContain('Cohorte 2027-1');
    expect(html).toMatch(/<svg[\s\S]*Activo/);
    expect(html).toMatch(/<time dateTime="2027-02-01T05:00:00.000Z"[^>]*>01\/02\/2027<\/time>/);
    expect(html).toMatch(/<time dateTime="2027-05-30T05:00:00.000Z"[^>]*>30\/05\/2027<\/time>/);
    expect(html).not.toContain('No se puede registrar');
  });

  it('CA-F2 sin cronograma muestra el mensaje del backend tal cual', () => {
    const html = render({
      status: S.READY,
      schedule: {
        ...ACTIVE,
        tieneCronograma: false,
        puedeRegistrarPausa: false,
        motivoNoDisponible: 'SIN_CRONOGRAMA_ASIGNADO',
        mensajeNoDisponible: 'El participante no tiene un cronograma asignado.',
      },
    });

    expect(html).toContain('El participante no tiene un cronograma asignado.');
    expect(html).not.toContain('Cohorte 2027-1');
  });

  it('CA-F2 con cronograma inactivo muestra sus datos y el motivo', () => {
    const mensaje =
      'El cronograma «Cohorte 2027-1» del participante está INACTIVO; solo se pueden registrar pausas sobre un cronograma ACTIVO.';
    const html = render({
      status: S.READY,
      schedule: {
        ...ACTIVE,
        estado: 'INACTIVO',
        puedeRegistrarPausa: false,
        motivoNoDisponible: 'CRONOGRAMA_NO_ACTIVO',
        mensajeNoDisponible: mensaje,
      },
    });

    expect(html).toContain('Inactivo');
    expect(html).toContain('No se puede registrar una pausa');
    expect(html).toContain(mensaje);
  });

  it('sin unidades temporales indica que el fin no está definido', () => {
    const html = render({
      status: S.READY,
      schedule: {
        ...ACTIVE,
        fechaFin: null,
        puedeRegistrarPausa: false,
        motivoNoDisponible: 'CRONOGRAMA_SIN_UNIDADES',
        mensajeNoDisponible: 'El cronograma «Cohorte 2027-1» no tiene unidades.',
      },
    });

    expect(html).toContain('Sin definir');
  });

  it('presenta el error de la consulta con role="alert" y reintento', () => {
    const html = render({
      status: S.ERROR,
      error: toApiError({}),
      onRetry: vi.fn(),
    });

    expect(html).toMatch(/role="alert"[\s\S]*No hay conexión/);
    expect(html).toContain('Reintentar');
  });
});
