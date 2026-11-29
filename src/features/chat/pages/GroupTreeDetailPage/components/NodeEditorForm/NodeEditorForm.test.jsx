import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { Button } from '@/shared/components/ui/Button/index.js';

import { VALORES_NODO_VACIOS } from '../../../../services/nodosAdmin.js';
import { NodeEditorForm } from './NodeEditorForm.jsx';

const props = (extra = {}) => ({
  formId: 'editor-nodo',
  values: { ...VALORES_NODO_VACIOS, orden: '5' },
  errors: {},
  saving: false,
  saveError: '',
  tiposNodo: [{ value: 't-1', label: 'MENSAJE' }],
  ordenHint:
    'Siguiente orden disponible: 5. No se pueden repetir ni saltar números.',
  onChange: vi.fn(),
  onSubmit: vi.fn(),
  ...extra,
});
const html = (extra) =>
  renderToStaticMarkup(<NodeEditorForm {...props(extra)} />);
const inputOrden = (markup) =>
  markup.match(/<input[^>]*id="nodo-orden"[^>]*>/)[0];

// Elementos del árbol (sin expandir componentes) que cumplen el predicado.
function buscar(nodo, predicado, encontrados = []) {
  if (Array.isArray(nodo))
    nodo.forEach((hijo) => buscar(hijo, predicado, encontrados));
  else if (nodo && typeof nodo === 'object' && nodo.props) {
    if (predicado(nodo)) encontrados.push(nodo);
    Object.values(nodo.props).forEach((valor) =>
      buscar(valor, predicado, encontrados),
    );
  }
  return encontrados;
}
const botonesUsar = (extra) =>
  buscar(
    NodeEditorForm(props(extra)),
    (el) =>
      el.type === Button &&
      String([el.props.children].flat().join('')).startsWith('Usar'),
  );

describe('NodeEditorForm · campo Orden (RF-25)', () => {
  it('la indicación reemplaza al texto anterior y se asocia al input', () => {
    const markup = html();

    expect(markup).not.toContain('Opcional. Número entero desde 1.');
    expect(markup).toContain(
      '<p id="nodo-orden-hint" class="m-0 text-[11px] leading-[1.45] text-[var(--text-muted)]">Siguiente orden disponible: 5. No se pueden repetir ni saltar números.</p>',
    );
    expect(inputOrden(markup)).toContain('aria-describedby="nodo-orden-hint"');
    expect(inputOrden(markup)).toContain('value="5"');
  });

  it('nodo inicial: campo de solo lectura (enfocable) con su indicación', () => {
    const markup = html({
      values: { ...VALORES_NODO_VACIOS, esNodoInicial: true, orden: '1' },
      ordenHint: 'El nodo inicial siempre tiene orden 1.',
      ordenFijo: true,
    });

    expect(inputOrden(markup)).toContain('readOnly=""');
    expect(inputOrden(markup)).not.toContain('disabled=""');
    expect(markup).toContain('El nodo inicial siempre tiene orden 1.');
  });

  it('error del backend junto al campo, en role="alert" y ligado al input', () => {
    const markup = html({
      errors: {
        orden: 'El orden 5 ya está asignado a otro nodo de este flujo.',
      },
    });

    expect(markup).toMatch(
      /<p id="nodo-orden-error"[^>]*role="alert">El orden 5 ya está asignado a otro nodo de este flujo\.<\/p>/,
    );
    expect(inputOrden(markup)).toContain(
      'aria-describedby="nodo-orden-error nodo-orden-hint"',
    );
    expect(inputOrden(markup)).toContain('aria-invalid="true"');
  });

  it('con orden_esperado aparece "Usar N" y aplica ese valor', () => {
    const onUsarOrden = vi.fn();
    const extra = {
      errors: { orden: 'El siguiente orden disponible es 6…' },
      ordenSugerencia: 6,
      onUsarOrden,
    };
    const [usar] = botonesUsar(extra);

    expect(html(extra)).toMatch(
      /<button[^>]*aria-describedby="nodo-orden-error"[^>]*>Usar 6<\/button>/,
    );
    expect(usar.props.type).toBe('button');
    usar.props.onClick();
    expect(onUsarOrden).toHaveBeenCalledWith(6);
  });

  it.each([
    [
      'sin sugerencia',
      { errors: { orden: 'Duplicado' }, ordenSugerencia: null },
    ],
    ['sin error', { errors: {}, ordenSugerencia: 6 }],
  ])('%s: no hay "Usar N"', (_caso, extra) => {
    expect(botonesUsar(extra)).toHaveLength(0);
    expect(html(extra)).not.toMatch(/>Usar \d/);
  });
});
