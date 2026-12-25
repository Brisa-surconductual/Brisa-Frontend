import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { toApiError } from '@/shared/utils/apiError.js';

import {
  findAll,
  hookStub,
  renderDirect,
} from '../../test-utils/directRender.js';

import { searchStudents } from '../../api/pausasAdministrativas/searcherStudents';
import { SearchableUserSelect } from './SearchableUserSelect.jsx';

vi.mock('react', async (importOriginal) =>
  (await import('../../test-utils/directRender.js')).mockReact(
    await importOriginal(),
  ),
);

vi.mock('../../api/pausasAdministrativas/searcherStudents', () => ({
  searchStudents: vi.fn(),
}));

// Índices de useState en SearchableUserSelect.
const S = Object.freeze({
  query: 0,
  results: 1,
  isOpen: 2,
  activeIndex: 3,
  selectedEmail: 4,
  selectedCohort: 5,
});

const USERS = Object.freeze([
  {
    idUsuario: 'u-1',
    correoElectronico: 'ana.perez@usco.edu.co',
    cohorte: { idCohorte: 'c1', nombreCohorte: 'Cohorte 2026-1' },
  },
  {
    idUsuario: 'u-2',
    correoElectronico: 'ana.perezm@usco.edu.co',
    cohorte: null,
  },
]);

const onChange = vi.fn();
const open = (extra = {}) => ({
  [S.query]: 'ana',
  [S.results]: USERS,
  [S.isOpen]: true,
  ...extra,
});
const tree = (values, props = {}) =>
  renderDirect(SearchableUserSelect, values, { value: '', onChange, ...props });
const options = (node) =>
  findAll(node, (element) => element.props.role === 'option');

beforeEach(() => onChange.mockReset());

describe('SearchableUserSelect · cohorte del participante', () => {
  it('CA-F2 muestra la cohorte de cada opción antes de elegir', () => {
    const [first, second] = options(tree(open())).map((option) =>
      renderToStaticMarkup(option),
    );

    expect(first).toContain('ana.perez@usco.edu.co');
    expect(first).toContain('Cohorte 2026-1');
    expect(second).toContain('ana.perezm@usco.edu.co');
    expect(second).toContain('Sin cohorte asignada');
  });

  it('al elegir guarda la cohorte del participante', () => {
    options(tree(open()))[0].props.onClick();

    expect(hookStub.setters[S.selectedCohort]).toHaveBeenCalledWith(
      'Cohorte 2026-1',
    );
    expect(onChange).toHaveBeenCalledWith('u-1');
  });

  it('muestra la cohorte de la selección', () => {
    const html = renderToStaticMarkup(
      tree({ [S.selectedCohort]: 'Cohorte 2026-1' }, { value: 'u-1' }),
    );

    expect(html).toMatch(/Participante seleccionado.*Cohorte 2026-1/);
  });

  it('sin selección no queda la cohorte anterior', () => {
    const html = renderToStaticMarkup(
      tree({ [S.selectedCohort]: 'Cohorte 2026-1' }),
    );

    expect(html).not.toContain('Cohorte 2026-1');
  });
});

describe('SearchableUserSelect · fallo de la búsqueda', () => {
  it.each([
    ['con respuesta', toApiError({ response: { status: 500 } }), 500],
    ['sin conexión', toApiError(new Error('Network Error')), 'sin respuesta'],
  ])('registra solo el estado HTTP: %s', async (_caso, error, estado) => {
    vi.useFakeTimers();
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(searchStudents).mockRejectedValue(error);

    tree({ [S.query]: 'ana' });
    hookStub.effects[0]();
    await vi.advanceTimersByTimeAsync(300);

    expect(consola.mock.calls).toEqual([
      ['Error buscando usuarios. Estado HTTP:', estado],
    ]);
    expect(hookStub.setters[S.isOpen]).toHaveBeenLastCalledWith(false);
    consola.mockRestore();
    vi.useRealTimers();
  });
});

const input = (node) =>
  findAll(node, (element) => element.props.role === 'combobox')[0];

describe('SearchableUserSelect · consulta y lista', () => {
  it('consulta corta: no pide nada ni toca el estado en el efecto', async () => {
    vi.useFakeTimers();
    vi.mocked(searchStudents).mockReset();

    tree({ [S.query]: 'a' });
    const limpiar = hookStub.effects[0]();
    await vi.advanceTimersByTimeAsync(300);

    expect(searchStudents).not.toHaveBeenCalled();
    expect(limpiar).toBeUndefined();
    expect(hookStub.setters[S.results]).not.toHaveBeenCalled();
    expect(hookStub.setters[S.isOpen]).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('escribir una consulta corta vacía y cierra la lista', () => {
    input(tree(open())).props.onChange({ target: { value: 'a' } });

    expect(hookStub.setters[S.results]).toHaveBeenCalledWith([]);
    expect(hookStub.setters[S.isOpen]).toHaveBeenCalledWith(false);
  });

  it('consulta válida: busca y abre la lista con los resultados', async () => {
    vi.useFakeTimers();
    vi.mocked(searchStudents).mockResolvedValue(USERS);

    tree({ [S.query]: ' ana ' });
    hookStub.effects[0]();
    await vi.advanceTimersByTimeAsync(300);

    expect(searchStudents).toHaveBeenLastCalledWith('ana');
    expect(hookStub.setters[S.results]).toHaveBeenCalledWith(USERS);
    expect(hookStub.setters[S.isOpen]).toHaveBeenLastCalledWith(true);
    vi.useRealTimers();
  });

  it('borrar la consulta tras buscar: la respuesta tardía no reabre la lista', async () => {
    vi.useFakeTimers();
    let responder;
    vi.mocked(searchStudents).mockReturnValue(
      new Promise((resolve) => {
        responder = resolve;
      }),
    );

    tree({ [S.query]: 'ana' });
    const limpiar = hookStub.effects[0]();
    // Setters del render que lanzó la búsqueda (los que usa la respuesta tardía).
    const { [S.results]: setResults, [S.isOpen]: setIsOpen } = hookStub.setters;
    await vi.advanceTimersByTimeAsync(300);

    // El usuario borra el campo: React ejecuta la limpieza del efecto.
    input(tree(open())).props.onChange({ target: { value: '' } });
    limpiar();
    responder(USERS);
    await vi.advanceTimersByTimeAsync(0);

    expect(hookStub.setters[S.isOpen]).toHaveBeenCalledWith(false);
    expect(setIsOpen).not.toHaveBeenCalled();
    expect(setResults).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
