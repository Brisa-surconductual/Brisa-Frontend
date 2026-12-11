import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { CoordinatorAccessSettings } from './CoordinatorAccessSettings.jsx';

let role = 'COORDINADOR_PSI';

vi.mock('@/app/providers/index.js', () => ({ useAuth: () => ({ role }) }));
vi.mock('@/features/administracion/index.js', () => ({
  AccessModeCard: ({ permissionsPath }) => <p>{permissionsPath}</p>,
}));

describe('CoordinatorAccessSettings', () => {
  it('muestra la tarjeta solo a la coordinación de psicología', () => {
    role = 'COORDINADOR_PSI';
    expect(renderToStaticMarkup(<CoordinatorAccessSettings />)).toContain(
      '/app/administrativo/permisos-individuales',
    );

    role = 'ADMINISTRATIVO';
    expect(renderToStaticMarkup(<CoordinatorAccessSettings />)).toBe('');
  });
});
