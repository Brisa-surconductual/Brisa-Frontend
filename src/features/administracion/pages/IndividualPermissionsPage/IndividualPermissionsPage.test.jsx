import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { IndividualPermissionsPage } from './IndividualPermissionsPage.jsx';

const state = vi.hoisted(() => ({ value: {} }));

vi.mock('./hooks/useIndividualPermissionsPage.js', () => ({
  useIndividualPermissionsPage: () => state.value,
}));

const permission = {
  id: '11111111-1111-4111-8111-111111111111',
  scope: 'ACCESO_INDIVIDUAL',
  endDate: null,
  beneficiaryEmail: 'admin@usco.edu.co',
};

function render(value) {
  state.value = {
    codeDraft: '',
    codeError: '',
    code: null,
    list: { status: 'idle' },
    beneficiaries: [],
    form: { beneficiaryId: '', scope: '', endDate: '' },
    formErrors: {},
    mode: 'POR_PERMISO',
    ...value,
  };
  return renderToStaticMarkup(
    <MemoryRouter>
      <IndividualPermissionsPage />
    </MemoryRouter>,
  );
}

const NOTICE = /se aplicarán al activar/;

describe('IndividualPermissionsPage', () => {
  it('avisa solo en ABIERTA que los permisos aplicarán al activar POR_PERMISO', () => {
    expect(render({ mode: 'ABIERTA' })).toMatch(NOTICE);
    expect(render({ mode: 'POR_PERMISO' })).not.toMatch(NOTICE);
    expect(render({ mode: null })).not.toMatch(NOTICE);
  });

  it('sin participante solo pide el código', () => {
    const html = render({});

    expect(html).toContain('Código de participante');
    expect(html).not.toContain('Otorgar permiso');
  });

  it('lista los vigentes con revocar y ofrece otorgar', () => {
    const html = render({
      code: 'P-1A2B3C4D',
      list: { status: 'ready', permissions: [permission], discarded: 0 },
    });

    expect(html).toContain('admin@usco.edu.co');
    expect(html).toContain('Sin fecha de fin');
    expect(html).toContain('Revocar');
    expect(html).toContain('Otorgar permiso');
  });

  it('participante inexistente: lo dice y no ofrece otorgar', () => {
    const html = render({
      code: 'P-00000000',
      list: { status: 'unknown' },
    });

    expect(html).toContain('El participante no existe.');
    expect(html).not.toContain('Otorgar permiso');
  });
});
