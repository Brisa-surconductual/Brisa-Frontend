import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button } from '@/shared/components/ui/Button/index.js';
import { TextField } from '@/shared/components/ui/TextField/index.js';

import { ParticipantDiaryFilters } from './ParticipantDiaryFilters.jsx';

const DRAFT = Object.freeze({ startDate: '', endDate: '', emotionCode: '' });

// Recorre el árbol de elementos (sin montar) para obtener sus manejadores.
function find(node, predicate, found = []) {
  if (Array.isArray(node)) {
    node.forEach((child) => find(child, predicate, found));
    return found;
  }
  if (!node || typeof node !== 'object' || !node.props) return found;
  if (predicate(node)) found.push(node);
  find(node.props.children, predicate, found);
  return found;
}

function setup(changes = {}) {
  const props = {
    draft: DRAFT,
    errors: {},
    disabled: false,
    onChange: vi.fn(),
    onApply: vi.fn(),
    onClear: vi.fn(),
    ...changes,
  };
  const tree = ParticipantDiaryFilters(props);
  const fields = Object.fromEntries(
    find(tree, (node) => node.type === TextField).map((node) => [node.props.id, node.props]),
  );
  const buttons = find(tree, (node) => node.type === Button).map((node) => node.props);

  return { props, tree, fields, buttons };
}

describe('ParticipantDiaryFilters (RF-48)', () => {
  it('escribir solo informa el cambio del borrador: no aplica ni consulta', () => {
    const { props, fields } = setup();

    fields['diario-fecha-inicio'].onChange({ target: { value: '2026-12-01' } });
    fields['diario-fecha-fin'].onChange({ target: { value: '2026-12-07' } });
    fields['diario-codigo-estado'].onChange({ target: { value: 'ansioso' } });

    expect(props.onChange.mock.calls).toEqual([
      ['startDate', '2026-12-01'],
      ['endDate', '2026-12-07'],
      ['emotionCode', 'ansioso'],
    ]);
    expect(props.onApply).not.toHaveBeenCalled();
    expect(props.onClear).not.toHaveBeenCalled();
  });

  it('«Aplicar filtros» envía el formulario sin recargar la página', () => {
    const { props, tree, buttons } = setup();
    const event = { preventDefault: vi.fn() };

    expect(buttons[0]).toMatchObject({ type: 'submit' });
    tree.props.onSubmit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it('«Limpiar filtros» es un botón propio', () => {
    const { props, buttons } = setup();

    buttons[1].onClick();
    expect(props.onClear).toHaveBeenCalledTimes(1);
    expect(props.onApply).not.toHaveBeenCalled();
  });

  it('durante la carga ambos botones quedan deshabilitados', () => {
    const { buttons } = setup({ disabled: true });

    expect(buttons.map(({ disabled }) => disabled)).toEqual([true, true]);
  });

  it('muestra el borrador y los errores de cada campo', () => {
    const { fields } = setup({
      draft: { startDate: '2026-12-01', endDate: '2026-11-01', emotionCode: 'X' },
      errors: { endDate: 'Rango inválido.', emotionCode: 'Código inválido.' },
    });

    expect(fields['diario-fecha-inicio']).toMatchObject({ value: '2026-12-01', error: '', type: 'date' });
    expect(fields['diario-fecha-fin']).toMatchObject({ value: '2026-11-01', error: 'Rango inválido.', type: 'date' });
    expect(fields['diario-codigo-estado']).toMatchObject({ value: 'X', error: 'Código inválido.', maxLength: 40 });
  });

  it('el estado es un campo de texto: sin catálogo inventado ni lista deducida de la página', () => {
    const html = renderToStaticMarkup(<ParticipantDiaryFilters {...setup().props} />);

    expect(html).not.toContain('<select');
    expect(html).not.toContain('<option');
    expect(html).not.toContain('<datalist');
    expect(html).toContain('no hay un listado de estados disponible para el rol administrativo');
  });
});
