import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { TemporalUnitCard } from './TemporalUnitCard.jsx';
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

  it('no muestra un contador de contenidos sin una fuente confiable', () =>
    expect(render()).not.toMatch(/contenidos asociados/i));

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
