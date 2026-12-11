import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AccessModeView } from './AccessModeView.jsx';

const render = (props) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <AccessModeView permissionsPath="/permisos" {...props} />
    </MemoryRouter>,
  );

const ready = (mode, updatedBy = null) => ({
  status: 'ready',
  accessMode: { mode, updatedAt: '2026-12-10T05:00:00.000Z', updatedBy },
});

describe('AccessModeView', () => {
  it('el interruptor refleja la modalidad vigente', () => {
    const open = render(ready('ABIERTA'));
    const byPermission = render(ready('POR_PERMISO', 'coord@usco.edu.co'));

    expect(open).toContain('role="switch"');
    expect(open).toContain('aria-checked="false"');
    expect(open).toContain('Acceso abierto');
    expect(byPermission).toContain('aria-checked="true"');
    expect(byPermission).toContain('coord@usco.edu.co');
  });

  it('enlaza la gestión de permisos', () => {
    expect(render(ready('ABIERTA'))).toContain('href="/permisos"');
  });

  it('bloquea el interruptor mientras guarda y muestra el rechazo', () => {
    const html = render({
      ...ready('ABIERTA'),
      saving: true,
      saveError: 'No puede.',
    });

    expect(html).toContain('disabled=""');
    expect(html).toContain('No puede.');
  });

  it('sin datos no ofrece el interruptor', () => {
    expect(render({ status: 'loading' })).not.toContain('role="switch"');
    expect(
      render({ status: 'error', loadError: { mensaje: 'Falló.' } }),
    ).toContain('Falló.');
  });
});
