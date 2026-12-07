import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { TEXTO_DIARIO } from '../../types/diario.js';
import { NewDiaryEntryPage } from './NewDiaryEntryPage.jsx';

const hook = vi.hoisted(() => ({ value: null }));

vi.mock('./hooks/useNewDiaryEntryPage.js', () => ({
  useNewDiaryEntryPage: () => hook.value,
}));

const noop = () => {};

const BASE = Object.freeze({
  carga: { estado: 'listo', limitePalabras: 100, estados: [{ codigo: 'CALMA', nombre: 'Calma' }] },
  texto: '',
  palabras: 0,
  limite: 100,
  pegadoRechazado: false,
  codigoEstado: null,
  nivel: null,
  noSeguro: false,
  errores: {},
  enviando: false,
  errorEnvio: null,
  guardada: null,
  reintentarCarga: noop,
  cambiarTexto: noop,
  seleccionarEstado: noop,
  seleccionarNivel: noop,
  alternarNoSeguro: noop,
  enviar: noop,
  escribirOtra: noop,
  irAlInicio: noop,
});

function render(cambios = {}) {
  hook.value = { ...BASE, ...cambios };
  return renderToStaticMarkup(
    <MemoryRouter>
      <NewDiaryEntryPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  hook.value = null;
});

describe('NewDiaryEntryPage: advertencia de privacidad (RF-52)', () => {
  it('con el formulario disponible, la advertencia está dentro del formulario', () => {
    const html = render();
    const formulario = html.slice(html.indexOf('<form'), html.indexOf('</form>'));

    expect(formulario).toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
  });

  it('también durante el envío y con un error de envío', () => {
    expect(render({ enviando: true })).toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
    expect(
      render({ errorEnvio: { error: { status: 500, mensaje: 'Falla.', reintentable: true }, accion: null } }),
    ).toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
  });

  it('sin formulario (cargando, error de carga o entrada guardada) no hay editor ni advertencia', () => {
    expect(render({ carga: { estado: 'cargando' } })).not.toContain('<textarea');
    expect(
      render({ carga: { estado: 'error', error: { status: 403, mensaje: 'Debe aceptar.' }, accion: 'CONSENTIMIENTO' } }),
    ).not.toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
    expect(
      render({ guardada: { idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' } }),
    ).not.toContain('<textarea');
  });
});

describe('NewDiaryEntryPage: formulario', () => {
  it('el botón queda deshabilitado mientras se guarda', () => {
    expect(render({ enviando: true })).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(render()).not.toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  });

  it('no ofrece editar ni eliminar, y lo explica', () => {
    const html = render();

    expect(html).toContain('Una vez guardada, la entrada no podrá editarse ni eliminarse.');
    expect(html).not.toMatch(/>(Editar|Eliminar)</);
  });

  it('error de consentimiento al abrir: explica el bloqueo y lleva al consentimiento', () => {
    const html = render({
      carga: {
        estado: 'error',
        error: { status: 403, mensaje: 'Debe aceptar el consentimiento informado para usar el diario.' },
        accion: 'CONSENTIMIENTO',
      },
    });

    expect(html).toContain('Debe aceptar el consentimiento informado para usar el diario.');
    expect(html).toContain('href="/registro/consentimiento"');
    expect(html).not.toContain('<form');
  });
});
