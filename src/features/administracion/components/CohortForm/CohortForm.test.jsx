import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { CohortForm } from './CohortForm.jsx';

const FORM = Object.freeze({ name: 'Cohorte', startDate: '2026-02-02', endDate: '2026-05-29', scheduleId: 's-1' });
const OPTIONS = Object.freeze([Object.freeze({ value: 's-1', label: 'Cronograma uno' })]);

function render(props = {}) {
  return renderToStaticMarkup(
    <CohortForm
      form={FORM}
      scheduleOptions={OPTIONS}
      submitText="Crear cohorte"
      loadingText="Creando cohorte..."
      onChange={vi.fn()}
      onSubmit={vi.fn()}
      onCancel={vi.fn()}
      {...props}
    />,
  ).replaceAll('<!-- -->', '');
}

describe('Formulario de cohorte', () => {
  it('etiqueta los cuatro campos obligatorios y conserva los valores', () => {
    const html = render();

    for (const [id, label] of [
      ['cohort-name', 'Nombre de la cohorte'],
      ['cohort-start-date', 'Fecha de inicio'],
      ['cohort-end-date', 'Fecha de finalización'],
      ['cohort-schedule', 'Cronograma asociado'],
    ]) {
      expect(html).toMatch(new RegExp(`<label[^>]*for="${id}"[^>]*>${label}`));
      expect(html).toMatch(new RegExp(`id="${id}"[^>]*required=""|required=""[^>]*id="${id}"`));
    }
    expect(html).toContain('Los campos con * son obligatorios.');
    expect(html).toContain('value="Cohorte"');
    expect(html).toContain('value="2026-02-02"');
    expect(html).toMatch(/<option value="s-1" selected="">Cronograma uno<\/option>/);
    expect(html).toContain('noValidate=""');
  });

  it('muestra cada error junto a su campo y lo asocia por aria-describedby', () => {
    const html = render({
      errors: {
        name: 'El nombre de la cohorte es obligatorio.',
        endDate: 'La fecha de finalización del programa no puede ser anterior a la fecha de inicio.',
        scheduleId: 'Selecciona el cronograma asociado.',
      },
    });

    expect(html).toMatch(/id="cohort-name"[^>]*aria-invalid="true"[^>]*aria-describedby="cohort-name-error"/);
    expect(html).toMatch(/id="cohort-name-error"[^>]*role="alert">El nombre de la cohorte es obligatorio\./);
    expect(html).toMatch(/id="cohort-end-date-error"[^>]*role="alert">La fecha de finalización/);
    expect(html).toMatch(/id="cohort-schedule-error"[^>]*role="alert">Selecciona el cronograma/);
    expect(html).toMatch(/id="cohort-start-date"[^>]*aria-invalid="false"/);
  });

  it('ofrece cancelar y la acción principal, y deshabilita todo al procesar', () => {
    expect(render()).toMatch(/<button type="button"[^>]*>Cancelar<\/button>/);
    expect(render()).toMatch(/<button type="submit"[^>]*>Crear cohorte<\/button>/);

    const busy = render({ isSubmitting: true });
    expect(busy).toContain('<fieldset disabled=""');
    expect(busy).toContain('aria-busy="true"');
    expect(busy).toContain('Creando cohorte...');
  });

  it('sin cronogramas activos lo explica y no permite enviar', () => {
    const html = render({ hasActiveSchedules: false, scheduleOptions: [] });

    expect(html).toMatch(/role="alert"[\s\S]*No hay cronogramas activos/);
    expect(html).not.toContain('id="cohort-schedule"');
    expect(html).toMatch(/<button type="submit"[^>]*disabled=""/);
  });

  it('avisa cuando el cronograma actual ya no se puede usar, con el motivo', () => {
    expect(
      render({ replacedSchedule: { name: 'Cronograma antiguo', reason: 'Ya no está activo.' } }),
    ).toContain('El cronograma asociado, «Cronograma antiguo», ya no se puede usar: Ya no está activo.');
  });

  it('CA-F3-1: los de otra cohorte salen «Ocupado» con su nombre y no se pueden elegir', () => {
    const html = render({
      unavailableSchedules: [
        { id: 's-base', name: 'Base Brisa', reason: 'Es el cronograma base de los estudiantes sin cohorte.' },
        { id: 's-ocupado', name: 'Plan 2027', reason: 'Pertenece a la cohorte «Cohorte 2027-I».', occupied: true },
      ],
    });

    expect(html).toContain('Cronogramas no disponibles');
    expect(html).toMatch(/Base Brisa<\/span> · Es el cronograma base de los estudiantes sin cohorte\./);
    expect(html).toMatch(/Plan 2027<\/span> · <span[^>]*>Ocupado<\/span>Pertenece a la cohorte «Cohorte 2027-I»\./);
    expect(html).not.toContain('<option value="s-base"');
    expect(html).toMatch(/<option[^>]*disabled=""[^>]*>Plan 2027 \(Ocupado\. Pertenece a la cohorte «Cohorte 2027-I»\.\)<\/option>/);
  });

  it('si todos los activos están ocupados lo explica y no permite enviar', () => {
    const html = render({
      hasActiveSchedules: false,
      scheduleOptions: [],
      unavailableSchedules: [{ id: 's-ocupado', name: 'Ocupado', reason: 'Pertenece a la cohorte «X».' }],
    });

    expect(html).toMatch(/role="alert"[\s\S]*No hay cronogramas disponibles/);
    expect(html).toMatch(/<button type="submit"[^>]*disabled=""/);
  });

  it('muestra la duración de la plantilla junto a las fechas', () => {
    const html = render({
      scheduleDuration: { scheduleName: 'Cuatro semanas', days: 28, expectedEndDate: '2026-03-02', matches: true },
    });

    expect(html).toMatch(/role="status"[\s\S]*El cronograma «Cuatro semanas» dura 28 días, de la primera a la\s+última unidad\./);
    expect(html).toContain('Con esta fecha de inicio, el programa termina el');
    expect(html.indexOf('cohort-end-date')).toBeLessThan(html.indexOf('Cuatro semanas'));
    expect(html.indexOf('Cuatro semanas')).toBeLessThan(html.indexOf('cohort-schedule-title'));
  });

  it('avisa antes de enviar si el periodo no coincide con la plantilla', () => {
    const html = render({
      scheduleDuration: { scheduleName: 'Cuatro semanas', days: 28, expectedEndDate: '2026-03-02', matches: false },
    });

    expect(html).toContain('Las fechas no coinciden con el cronograma');
    expect(html).toMatch(/debe\s+terminar el 2 de mar de 2026\./);
  });

  it('un único h2 con subsecciones h3, sin h1 propio', () => {
    const html = render();

    expect(html.match(/<h2/g)).toHaveLength(1);
    expect(html.match(/<h3/g)).toHaveLength(2);
    expect(html).not.toContain('<h1');
  });
});
