import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ProfileTabs } from './ProfileTabs.jsx';
import { nextTabIndex, panelId, tabId } from './tabKeys.js';

const TABS = Object.freeze([
  { key: 'seguimiento', label: 'Seguimiento' },
  { key: 'alertas', label: 'Alertas' },
]);

const render = (activeKey) =>
  renderToStaticMarkup(
    <ProfileTabs tabs={TABS} activeKey={activeKey} onSelect={() => {}} />,
  );

describe('ProfileTabs: ARIA', () => {
  it('un tablist con una pestaña por sección, nombrado', () => {
    const html = render('seguimiento');

    expect(html).toMatch(
      /role="tablist"[^>]*aria-label="Secciones de la ficha"|aria-label="Secciones de la ficha"[^>]*role="tablist"/,
    );
    expect(html.match(/role="tab"/g)).toHaveLength(2);
  });

  it('solo la activa está seleccionada y en el orden de tabulación', () => {
    const html = render('alertas');
    const tabs = html.match(/<button[^>]*>/g);

    expect(tabs[0]).toMatch(/aria-selected="false"/);
    expect(tabs[0]).toMatch(/tabindex="-1"/);
    expect(tabs[1]).toMatch(/aria-selected="true"/);
    expect(tabs[1]).toMatch(/tabindex="0"/);
  });

  it('cada pestaña controla su panel y tiene un identificador propio', () => {
    const html = render('seguimiento');

    for (const { key } of TABS) {
      expect(html).toContain(`id="${tabId(key)}"`);
      expect(html).toContain(`aria-controls="${panelId(key)}"`);
    }
    expect(tabId('alertas')).not.toBe(panelId('alertas'));
  });

  it('zona táctil de al menos 44 px y texto visible', () => {
    const html = render('seguimiento');

    expect(html).toMatch(/min-h-\[44px\]/);
    expect(html).toContain('>Seguimiento<');
    expect(html).toContain('>Alertas<');
  });
});

describe('nextTabIndex: teclado de WAI-ARIA Tabs', () => {
  it.each([
    ['ArrowRight', 0, 2, 1],
    ['ArrowRight', 1, 2, 0],
    ['ArrowLeft', 1, 2, 0],
    ['ArrowLeft', 0, 2, 1],
    ['Home', 1, 3, 0],
    ['End', 0, 3, 2],
  ])('%s desde %i de %i → %i', (key, index, count, expected) => {
    expect(nextTabIndex(key, index, count)).toBe(expected);
  });

  it.each(['Tab', 'Enter', ' ', 'ArrowUp', 'ArrowDown', 'a'])(
    '%s no mueve el foco',
    (key) => {
      expect(nextTabIndex(key, 0, 2)).toBeNull();
    },
  );

  it('sin pestañas no hay a dónde ir', () => {
    expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
  });
});
