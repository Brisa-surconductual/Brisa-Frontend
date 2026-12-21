import { describe, expect, it } from 'vitest';

import { ADHERENCE_FORMAT, isAdherence } from './formatAdherence.js';

describe('Formato de la adherencia agregada (RF-67, RF-132, RF-141)', () => {
  it.each([
    [34, '34,0\u00a0%'],
    [68.4, '68,4\u00a0%'],
    [0, '0,0\u00a0%'],
    [100, '100,0\u00a0%'],
  ])('%s se muestra como %s, sin multiplicar', (value, expected) => {
    expect(ADHERENCE_FORMAT.format(value)).toBe(expected);
  });

  it.each([
    [34, true],
    [0, true],
    [100, true],
    [null, false],
    [undefined, false],
    [-1, false],
    [100.1, false],
    [Number.NaN, false],
    ['34', false],
  ])('isAdherence(%s) = %s', (value, expected) => {
    expect(isAdherence(value)).toBe(expected);
  });
});
