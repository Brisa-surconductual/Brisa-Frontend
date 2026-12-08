import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { ACCION_ERROR } from '../../../services/entradaDiario.js';
import { TEXTO_DIARIO } from '../../../types/diario.js';
import { CravingScale } from './CravingScale.jsx';
import { EntryTextArea } from './EntryTextArea.jsx';
import { ErrorNotice } from './ErrorNotice.jsx';
import { GuiasOpcionales } from './GuiasOpcionales.jsx';

const noop = () => {};

const textArea = (props) =>
  renderToStaticMarkup(
    <EntryTextArea
      texto=""
      palabras={0}
      limite={100}
      pegadoRechazado={false}
      onChange={noop}
      {...props}
    />,
  );

describe('EntryTextArea', () => {
  it('inicia en «0 / 100 palabras»', () => {
    expect(textArea()).toContain('0 / 100 palabras');
  });

  it('avisa desde 80 y en el límite', () => {
    expect(textArea({ palabras: 80 })).toContain('acercando al límite');
    expect(textArea({ palabras: 100 })).toContain('Llegaste al límite');
  });

  it('el error de campo se anuncia', () => {
    expect(textArea({ error: 'Vacío' })).toContain('role="alert"');
  });
});

describe('EntryTextArea: advertencia de privacidad (RF-52)', () => {
  const ADVERTENCIA =
    'No escribas nombres, teléfonos ni datos que permitan identificarte';

  it('muestra el texto exacto del RF, sin esperar a un error', () => {
    const html = textArea();

    expect(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD).toBe(ADVERTENCIA);
    expect(html).toContain(`<span class="text-pretty">${ADVERTENCIA}</span>`);
  });

  it('sigue visible con texto, en el límite, con error o con pegado rechazado', () => {
    for (const props of [
      { texto: 'hola', palabras: 1 },
      { palabras: 100 },
      { error: 'Vacío' },
      { pegadoRechazado: true, palabras: 100 },
    ]) {
      expect(textArea(props).match(new RegExp(ADVERTENCIA, 'g'))).toHaveLength(1);
    }
  });

  it('está junto al campo, antes del texto, y se anuncia al enfocarlo', () => {
    const html = textArea({ error: 'Vacío' });

    expect(html.indexOf(ADVERTENCIA)).toBeLessThan(html.indexOf('<textarea'));
    expect(html).toMatch(/<p id="diario-texto-privacidad"[^>]*>/);
    expect(html).toContain(
      'aria-describedby="diario-texto-privacidad diario-texto-contador diario-texto-error"',
    );
  });

  it('es un aviso permanente, no una alerta, con estilos del sistema y un ícono decorativo', () => {
    const aviso = textArea().match(/<p id="diario-texto-privacidad"[\s\S]*?<\/p>/)[0];

    expect(aviso).not.toMatch(/role="(alert|status)"/);
    expect(aviso).toContain('bg-[var(--info-bg)]');
    expect(aviso).toContain('text-[var(--info-text)]');
    expect(aviso).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('el texto de ejemplo no promete acceso exclusivo', () => {
    const placeholder = textArea().match(/placeholder="([^"]*)"/)[1];

    expect(placeholder).not.toMatch(/solo para ti|nadie más|privado|exclusiv/i);
    expect(placeholder.length).toBeGreaterThan(0);
  });
});

describe('CravingScale', () => {
  const escala = (props) =>
    renderToStaticMarkup(
      <CravingScale
        nivel={null}
        noSeguro={false}
        onNivel={noop}
        onNoSeguro={noop}
        {...props}
      />,
    );

  it('«No estoy seguro» deshabilita la escala y la controla', () => {
    const html = escala({ noSeguro: true });

    expect(html).toMatch(/<fieldset[^>]* disabled=""/);
    expect(html).toContain('aria-controls="diario-deseo-escala"');
  });

  it('con la escala activa no está deshabilitada', () => {
    expect(escala()).not.toMatch(/<fieldset[^>]* disabled=""/);
  });

  it('el contenedor enfocable es un grupo con nombre', () => {
    expect(escala()).toMatch(
      /role="group"[^>]*aria-labelledby="diario-deseo-leyenda"/,
    );
  });
});

describe('ErrorNotice', () => {
  const aviso = (accion) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ErrorNotice
          error={{ status: 403, codigo: 'X', mensaje: 'Debe aceptar' }}
          accion={accion}
          onRetry={noop}
        />
      </MemoryRouter>,
    );

  it('403 de consentimiento: mensaje del backend y enlace al consentimiento del usuario con sesión', () => {
    const html = aviso(ACCION_ERROR.CONSENTIMIENTO);

    expect(html).toContain('Debe aceptar');
    expect(html).toContain('href="/registro/consentimiento"');
    expect(html).not.toContain('reconsentimiento');
    expect(html).not.toContain('/registro/cuenta');
  });

  it('403 de consentimiento: no ofrece reintentar (no es un fallo transitorio)', () => {
    expect(aviso(ACCION_ERROR.CONSENTIMIENTO)).not.toContain('Reintentar');
  });

  it('error sin mensaje (carga fallida, D20): texto genérico y reintento', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ErrorNotice
          error={{
            status: 500,
            codigo: 'DESCONOCIDO',
            mensaje: '',
            reintentable: true,
          }}
          onRetry={noop}
        />
      </MemoryRouter>,
    );

    expect(html).toContain('error inesperado');
    expect(html).toContain('Reintentar');
  });

  it('otro error: sin enlace', () => {
    expect(aviso(undefined)).not.toContain('/registro/consentimiento');
  });
});

describe('GuiasOpcionales (RF-41)', () => {
  const guias = [
    { texto: 'Guía de prueba 1' },
    { texto: 'Guía de prueba 2' },
    { texto: 'Guía de prueba 3' },
  ];
  const panel = (props) =>
    renderToStaticMarkup(
      <GuiasOpcionales guias={guias} abiertoAlInicio {...props} />,
    );

  it('sin guías no pinta nada', () => {
    expect(panel({ guias: [] })).toBe('');
  });

  it('pinta el título y las guías en el orden recibido, sin modificarlas', () => {
    const html = panel();
    const items = [...html.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => m[1]);

    expect(html).toContain('Guías opcionales');
    expect(items).toEqual(['Guía de prueba 1', 'Guía de prueba 2', 'Guía de prueba 3']);
  });

  it('abierto si el campo estaba vacío; colapsado si ya había texto', () => {
    expect(panel()).toContain('aria-expanded="true"');
    expect(panel()).not.toMatch(/<ul[^>]*hidden/);

    const colapsado = panel({ abiertoAlInicio: false });
    expect(colapsado).toContain('aria-expanded="false"');
    expect(colapsado).toMatch(/<ul[^>]*hidden=""/);
    // Contraído, las guías siguen en el documento, solo ocultas.
    expect(colapsado).toContain('Guía de prueba 1');
  });

  it('disclosure accesible: botón con aria-controls hacia la lista', () => {
    const html = panel();

    expect(html).toMatch(/<button type="button" id="diario-guias-boton" aria-expanded="true" aria-controls="diario-guias-lista"/);
    expect(html).toContain('id="diario-guias-lista"');
    expect(html).toContain('aria-labelledby="diario-guias-boton"');
  });

  it('es solo referencia: sin campos, enlaces, alertas ni datos técnicos', () => {
    const html = panel({
      guias: [{ texto: 'Guía de prueba 1', id_guia: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f', tipo: 'PREGUNTA' }],
    });

    expect(html).not.toMatch(/<a |<input|<textarea|role="alert"|aria-live/);
    expect(html).not.toContain('c1d2e3f4');
    expect(html).not.toContain('PREGUNTA');
    expect(html.match(/<button/g)).toHaveLength(1);
  });

  it('usa tokens del sistema de diseño, sin colores fijos', () => {
    const html = panel();

    expect(html).toContain('bg-[var(--surface-card)]');
    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b|rgb\(/i);
  });
});
