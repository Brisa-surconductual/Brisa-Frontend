import { nextTabIndex, panelId, tabId } from './tabKeys.js';

/*
 * Pestañas de la ficha (patrón WAI-ARIA Tabs, activación automática,
 * tabindex itinerante). Solo presenta: la pestaña activa la decide quien
 * lo usa. Los paneles (`role="tabpanel"`) los pinta la página con
 * `tabId` y `panelId` de aquí. `tabs` es [{ key, label }].
 */

export function ProfileTabs({
  tabs,
  activeKey,
  onSelect,
  label = 'Secciones de la ficha',
}) {
  function handleKeyDown(event, index) {
    const next = nextTabIndex(event.key, index, tabs.length);
    if (next === null) return;

    event.preventDefault();
    onSelect(tabs[next].key);
    document.getElementById(tabId(tabs[next].key))?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex flex-wrap gap-[var(--space-1)] border-b border-[var(--surface-border)]"
    >
      {tabs.map(({ key, label: text }, index) => {
        const active = key === activeKey;

        return (
          <button
            key={key}
            id={tabId(key)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={panelId(key)}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`-mb-px min-h-[44px] min-w-[44px] cursor-pointer border-0 border-b-2 bg-transparent px-[var(--space-4)] text-[length:var(--font-size-sm)] font-bold transition-colors duration-150 motion-reduce:transition-none ${
              active
                ? 'border-b-[var(--brand-500)] text-[var(--brand-600)]'
                : 'border-b-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
