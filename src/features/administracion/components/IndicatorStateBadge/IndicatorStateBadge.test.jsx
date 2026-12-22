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
  resolvedAlertCount: 0,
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

  it('con fecha del último cálculo correcto: la muestra en hora de Colombia', () => {
    const markup = renderToStaticMarkup(<IndicatorStateBadge state="ERROR_CALCULO" calculatedAt="2026-12-18T15:00:00.000Z" />);

    expect(textOf(<IndicatorStateBadge state="ERROR_CALCULO" calculatedAt="2026-12-18T15:00:00.000Z" />))
      .toBe('Error de cálculo Último cálculo correcto: 18 de dic de 2026, 10:00 (hora de Colombia)');
    expect(markup).toContain('dateTime="2026-12-18T15:00:00.000Z"');
  });

  it.each([null, 'no-es-fecha', '2026-12-18 15:00'])('fecha %s: no se inventa ninguna', (calculatedAt) => {
    expect(textOf(<IndicatorStateBadge state="DESACTUALIZADO" calculatedAt={calculatedAt} />)).toBe('Desactualizado');
  });

  it('sin estado que avisar, la fecha sola no muestra nada', () => {
    expect(renderToStaticMarkup(<IndicatorStateBadge state="ACTUALIZADO" calculatedAt="2026-12-18T15:00:00.000Z" />)).toBe('');
  });

  it('tabla y tarjeta del listado muestran la fecha del estado de cada indicador', () => {
    const entry = { ...ENTRY, calculatedAt: { adherence: '2026-12-18T15:00:00.000Z' } };

    for (const element of [
      <TrackingTable key="t" rows={[{ entry, detailPath: null }]} sort={{ field: null }} onSort={() => {}} />,
      <TrackingEntryCard key="c" entry={entry} />,
    ]) {
      expect(textOf(element)).toContain('Último cálculo correcto: 18 de dic de 2026, 10:00');
    }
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
