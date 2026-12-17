import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { ProfileIndicator } from '../ProfileIndicator/index.js';
import { TrackingEntryCard } from '../TrackingEntryCard/index.js';
import { TrackingTable } from '../TrackingTable/index.js';

import { IndicatorStateBadge } from './index.js';

const textOf = (element) =>
  renderToStaticMarkup(<MemoryRouter>{element}</MemoryRouter>)
    .replaceAll('<!-- -->', '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ENTRY = Object.freeze({
  code: 'P-7F3A91C2',
  progressLevel: 'INICIAL',
  adherence: 0.41,
  activeAlertCount: 0,
  attendedAlertCount: 0,
  activeAlertTypes: [],
  states: { adherence: 'ERROR_CALCULO', level: 'DESACTUALIZADO' },
});

describe('IndicatorStateBadge (RF-56)', () => {
  it.each([
    ['CALCULANDO', 'Calculando'],
    ['ERROR_CALCULO', 'Error de cálculo'],
    ['DESACTUALIZADO', 'Desactualizado'],
  ])('%s: «%s»', (state, label) => {
    expect(textOf(<IndicatorStateBadge state={state} />)).toBe(label);
  });

  it.each(['ACTUALIZADO', null, undefined, 'OTRO'])('%s: no muestra nada', (state) => {
    expect(renderToStaticMarkup(<IndicatorStateBadge state={state} />)).toBe('');
  });

  it('la ficha conserva el último valor junto al estado', () => {
    const text = textOf(<dl><ProfileIndicator label="Tasa de adherencia" value="41 %" description="d" state="ERROR_CALCULO" /></dl>);

    expect(text).toContain('41 %');
    expect(text).toContain('Error de cálculo');
  });

  it.each([
    ['tabla', <TrackingTable key="t" rows={[{ entry: ENTRY, detailPath: null }]} sort={{ field: null }} onSort={() => {}} />],
    ['tarjeta', <TrackingEntryCard key="c" entry={ENTRY} />],
  ])('%s del listado: muestra el estado de cada indicador', (_, element) => {
    const text = textOf(element);

    expect(text).toContain('Error de cálculo');
    expect(text).toContain('Desactualizado');
  });
});
