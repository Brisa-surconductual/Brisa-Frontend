import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NotificationSettingsPanel } from './NotificationSettingsPanel.jsx';

const settings = {
  LIMITE_DIARIO: { dias_habiles: 2, fines_semana: 3 },
  INTERVALO_MINIMO: { horas: 3 },
  FRANJAS_HORARIAS: [
    ['MANANA', '07:00', '11:59'],
    ['TARDE', '12:00', '17:59'],
    ['NOCHE', '18:00', '21:59'],
  ].map(([segmento, hora_inicio, hora_fin]) => ({
    segmento,
    hora_inicio,
    hora_fin,
    habilitada_dias_habiles: true,
    habilitada_fines_semana: segmento !== 'NOCHE',
  })),
};

const render = (props) =>
  renderToStaticMarkup(
    <NotificationSettingsPanel settings={settings} errors={{}} {...props} />,
  );

describe('Panel de horarios y límites', () => {
  it('muestra las tres franjas con sus horas y encendidos', () => {
    const html = render();

    expect(html.match(/type="time"/g)).toHaveLength(6);
    expect(html.match(/type="checkbox"/g)).toHaveLength(6);
    expect(html).toContain('value="21:59"');
    expect(html).toContain('Mañana');
  });

  it('muestra los límites, el intervalo, el resumen y un guardar por bloque', () => {
    const html = render();

    expect(html.match(/type="number"/g)).toHaveLength(3);
    expect(html).toContain('Entre semana: hasta 2 al día');
    expect(html).toContain('Hora de Colombia');
    expect(html.match(/type="submit"/g)).toHaveLength(3);
  });

  it('pone el error en el bloque que se estaba guardando', () => {
    const html = render({
      errors: {
        INTERVALO_MINIMO: { mensaje: 'Valor no permitido.', terminos: [] },
      },
    });

    expect(html).toContain('role="alert"');
    expect(html).toContain('Valor no permitido.');
  });

  it('tiene la región de avisos lista antes de que haya un aviso', () => {
    expect(render()).toMatch(/<p role="status" class="sr-only"><\/p>/);
  });

  it('muestra el aviso en el bloque guardado y lo anuncia', () => {
    const html = render({
      notice: { type: 'INTERVALO_MINIMO', text: 'Cambios guardados.' },
    });
    const card = html
      .split('<form')
      .find((form) => form.includes('ajuste-INTERVALO_MINIMO'));

    expect(html).toContain(
      '<p role="status" class="sr-only">Cambios guardados.</p>',
    );
    expect(card).toContain('Cambios guardados.');
    expect(html.match(/Cambios guardados\./g)).toHaveLength(2);
  });

  it('distingue la carga del fallo de la consulta', () => {
    expect(render({ settings: null, isLoading: true })).toContain(
      'Cargando configuración',
    );
    const failed = render({
      settings: null,
      loadError: { mensaje: '', reintentable: true, codigo: 'X' },
      onRetry: () => {},
    });

    expect(failed).toContain('Reintentar');
    expect(failed).not.toContain('type="time"');
  });

  it('marca como guardando cada bloque que sigue en curso', () => {
    const html = render({
      savingTypes: ['LIMITE_DIARIO', 'INTERVALO_MINIMO'],
    });

    expect(html.match(/Guardando\.\.\./g)).toHaveLength(2);
  });

  it('con datos en pantalla, un fallo de recarga no oculta los bloques', () => {
    const html = render({
      loadError: { mensaje: 'Sin respuesta.', reintentable: true },
      onRetry: () => {},
    });

    expect(html).toContain('Sin respuesta.');
    expect(html.match(/type="time"/g)).toHaveLength(6);
  });
});
