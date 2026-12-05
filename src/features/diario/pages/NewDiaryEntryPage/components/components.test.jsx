import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { ACCION_ERROR } from '../../../services/entradaDiario.js';
import { CravingScale } from './CravingScale.jsx';
import { EntryTextArea } from './EntryTextArea.jsx';
import { ErrorNotice } from './ErrorNotice.jsx';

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

  it('403 de consentimiento: mensaje del backend y enlace', () => {
    const html = aviso(ACCION_ERROR.CONSENTIMIENTO);

    expect(html).toContain('Debe aceptar');
    expect(html).toContain('href="/registro/consentimiento"');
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
