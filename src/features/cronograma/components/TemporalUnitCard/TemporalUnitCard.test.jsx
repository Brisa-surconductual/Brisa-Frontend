import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { TemporalUnitCard } from './TemporalUnitCard.jsx';
import { associatedContentLabel } from '../../utils/associatedContentLabel.js';
import { TemporalUnitList } from '../TemporalUnitList/TemporalUnitList.jsx';
import { findAll, textOf } from '../../test-utils/directRender.js';

const UNIT = Object.freeze({
  idUnidadTemporal: 'u-1',
  nombreUnidadTemporal: 'Semana QA',
  orden: 2,
  fechaInicio: '2026-11-02T00:00:00.000Z',
  fechaFin: '2026-11-08T00:00:00.000Z',
  status: 'ACTIVA',
  esUtilizadoPorUsuario: true,
});

const render = (unit = UNIT) =>
  renderToStaticMarkup(<TemporalUnitCard unit={unit} onViewDetails={() => {}} />);

describe('Tarjeta de unidad temporal', () => {
  it('conserva orden, nombre, fechas y uso', () => {
    const html = render();

    expect(html).toContain('Semana QA</h3>');
    expect(html).toMatch(/Orden <\/span>2/);
    expect(html).toContain('2026-11-02 — 2026-11-08');
    expect(html).toContain('En uso');
  });

  it.each([
    ['ACTIVA', 'Activa'],
    ['COMPLETADA', 'Completada'],
    ['BLOQUEADA', 'Bloqueada'],
    ['POR_DEFINIR', 'Por definir'],
  ])('muestra el estado %s con su etiqueta', (status, label) =>
    expect(render({ ...UNIT, status })).toContain(label));

  it('el detalle es un botón con nombre accesible', () =>
    expect(render()).toMatch(
      /<button type="button"[^>]*>Ver detalles<span class="sr-only"> de Semana QA<\/span>/,
    ));

  it('la lista entrega la unidad al abrir el detalle', () => {
    const onViewDetails = vi.fn();
    const list = TemporalUnitList({ units: [UNIT], onViewDetails });

    list.props.children[0].props.onViewDetails();
    expect(onViewDetails).toHaveBeenCalledWith(UNIT);
  });
});

describe('Acceso directo a asociar contenido', () => {
  const LOCK = 'El cronograma está activo. La programación es de solo lectura.';
  const associateButton = (tree) =>
    findAll(
      tree,
      (el) => el.type === 'button' && textOf(el).includes('Asociar contenido'),
    )[0];

  it('habilitado: acción visible con nombre accesible de la unidad', () => {
    const html = render();

    expect(html).toMatch(
      /<button type="button"[^>]*>(?:(?!<\/button>).)*Asociar contenido<span class="sr-only"> a Semana QA<\/span>/,
    );
    expect(html).not.toContain('aria-disabled');
    expect(html).not.toContain(LOCK);
  });

  it('habilitado: delega en onAssociateContent', () => {
    const onAssociateContent = vi.fn();
    const tree = TemporalUnitCard({ unit: UNIT, onAssociateContent });

    associateButton(tree).props.onClick({ preventDefault: vi.fn() });
    expect(onAssociateContent).toHaveBeenCalledTimes(1);
  });

  it('bloqueado: aria-disabled, motivo visible y enlazado, sin color como única señal', () => {
    const html = renderToStaticMarkup(
      <TemporalUnitCard unit={UNIT} associationLockedReason={LOCK} />,
    );

    expect(html).toMatch(
      /<button type="button" aria-disabled="true" aria-describedby="asociar-bloqueo-u-1"/,
    );
    expect(html).toContain(`id="asociar-bloqueo-u-1"`);
    expect(html).toMatch(/<p id="asociar-bloqueo-u-1"[^>]*>([^<]*)<\/p>/);
    expect(html.match(/<p id="asociar-bloqueo-u-1"[^>]*>([^<]*)<\/p>/)[1]).toBe(LOCK);
    expect(html).toContain('lucide-lock');
  });

  it('bloqueado: la guarda impide la operación aunque se active con teclado', () => {
    const onAssociateContent = vi.fn();
    const preventDefault = vi.fn();
    const tree = TemporalUnitCard({
      unit: UNIT,
      onAssociateContent,
      associationLockedReason: LOCK,
    });

    associateButton(tree).props.onClick({ preventDefault });
    expect(onAssociateContent).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalled();
  });

  it('conserva "Ver detalles" junto a la nueva acción', () => {
    const html = renderToStaticMarkup(
      <TemporalUnitCard unit={UNIT} associationLockedReason={LOCK} />,
    );

    expect(html).toContain('Ver detalles<span class="sr-only"> de Semana QA</span>');
  });

  it.each([
    [0, 'Sin contenidos asociados'],
    [1, '1 contenido asociado'],
    [3, '3 contenidos asociados'],
  ])('muestra el contador real %i como "%s"', (cantidadContenidosAsociados, label) =>
    expect(render({ ...UNIT, cantidadContenidosAsociados })).toContain(label));

  it.each([
    ['ausente', undefined],
    ['nulo', null],
    ['negativo', -1],
    ['decimal', 2.5],
    ['texto', '3'],
  ])('dato %s: no inventa un contador ni muestra cero', (_caso, cantidadContenidosAsociados) => {
    const html = render({ ...UNIT, cantidadContenidosAsociados });

    expect(html).not.toMatch(/contenidos? asociados?/i);
    expect(associatedContentLabel(cantidadContenidosAsociados)).toBeNull();
  });

  it('cada tarjeta muestra el contador de su propia unidad', () => {
    const list = TemporalUnitList({
      units: [
        { ...UNIT, idUnidadTemporal: 'u-1', cantidadContenidosAsociados: 2 },
        { ...UNIT, idUnidadTemporal: 'u-2', nombreUnidadTemporal: 'Semana 2', cantidadContenidosAsociados: 0 },
      ],
    });
    const [first, second] = list.props.children.map((card) =>
      renderToStaticMarkup(card),
    );

    expect(first).toContain('2 contenidos asociados');
    expect(second).toContain('Semana 2');
    expect(second).toContain('Sin contenidos asociados');
  });

  it('la lista entrega la unidad y el motivo de bloqueo a cada tarjeta', () => {
    const onAssociateContent = vi.fn();
    const list = TemporalUnitList({
      units: [UNIT],
      onAssociateContent,
      associationLockedReason: LOCK,
    });
    const card = list.props.children[0];

    expect(card.props.associationLockedReason).toBe(LOCK);
    card.props.onAssociateContent();
    expect(onAssociateContent).toHaveBeenCalledWith(UNIT);
  });
});
