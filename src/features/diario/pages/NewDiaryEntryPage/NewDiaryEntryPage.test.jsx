import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { TEXTO_DIARIO } from '../../types/diario.js';
import { NewDiaryEntryPage } from './NewDiaryEntryPage.jsx';

const hook = vi.hoisted(() => ({ value: null, guias: [] }));

vi.mock('./hooks/useNewDiaryEntryPage.js', () => ({
  useNewDiaryEntryPage: () => hook.value,
}));
// RF-41: el hook real consulta GET /diario/guias; aquí se fija su resultado.
vi.mock('./hooks/useGuiasOpcionales.js', () => ({
  useGuiasOpcionales: () => hook.guias,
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

function render(cambios = {}, guias = []) {
  hook.value = { ...BASE, ...cambios };
  hook.guias = guias;
  return renderToStaticMarkup(
    <MemoryRouter>
      <NewDiaryEntryPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  hook.value = null;
  hook.guias = [];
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

describe('NewDiaryEntryPage: guías opcionales (RF-41)', () => {
  // Textos ficticios: los reales salen del cronograma publicado en la BD.
  const TRES = [
    { texto: 'Guía de prueba 1' },
    { texto: 'Guía de prueba 2' },
    { texto: 'Guía de prueba 3' },
  ];
  const formulario = (html) =>
    html.slice(html.indexOf('<form'), html.indexOf('</form>'));
  const textarea = (html) =>
    html.slice(html.indexOf('<textarea'), html.indexOf('</textarea>'));

  it('CA-1: con guías, el panel aparece dentro del formulario y antes del campo', () => {
    const html = formulario(render({}, TRES));

    expect(html).toContain('Guías opcionales');
    expect(html.match(/<li/g)).toHaveLength(3);
    expect(html.indexOf('Guías opcionales')).toBeLessThan(html.indexOf('<textarea'));
  });

  it('la advertencia de RF-52 sigue presente con el panel', () => {
    expect(formulario(render({}, TRES))).toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
  });

  it('CA-2: sin guías (sin unidad, `items: []` o fallo del endpoint) no hay panel y el formulario funciona', () => {
    const html = render({}, []);

    expect(html).not.toContain('Guías opcionales');
    expect(html).toContain('<textarea');
    expect(html).toContain('Guardar entrada');
    expect(html).toContain(TEXTO_DIARIO.ADVERTENCIA_PRIVACIDAD);
    expect(html).not.toContain('role="alert"');
  });

  it('CA-3: no inserta texto en el editor ni toca el borrador', () => {
    expect(textarea(render({ texto: '' }, TRES))).not.toContain('Guía de prueba');

    const borrador = 'Hoy me costó concentrarme';
    const html = render({ texto: borrador, palabras: 4 }, TRES);

    expect(textarea(html)).toContain(`>${borrador}`);
    expect(textarea(html)).not.toContain('Guía de prueba');
    expect(html).toContain('4 / 100');
  });

  it('nace abierto con el campo vacío y colapsado si ya hay texto', () => {
    expect(render({ texto: '' }, TRES)).toContain('aria-expanded="true"');
    expect(render({ texto: 'Hola', palabras: 1 }, TRES)).toContain('aria-expanded="false"');
  });

  it('no añade validaciones ni bloquea el envío', () => {
    const html = render({}, TRES);

    expect(html).not.toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html.match(/aria-invalid="true"/g)).toBeNull();
  });

  it('sin formulario (cargando, error de carga o entrada guardada) no hay panel', () => {
    expect(render({ carga: { estado: 'cargando' } }, TRES)).not.toContain('Guías opcionales');
    expect(
      render({ carga: { estado: 'error', error: { status: 503, mensaje: 'No disponible.' }, accion: null } }, TRES),
    ).not.toContain('Guías opcionales');
    expect(
      render({ guardada: { idEntrada: 'e-1', fechaHoraRegistro: '2026-12-06T15:00:00Z' } }, TRES),
    ).not.toContain('Guías opcionales');
  });
});
