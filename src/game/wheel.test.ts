import { describe, expect, it } from 'vitest';
import type { Sector } from './types';
import { WHEEL_SECTORS } from './wheel';

const isSpecial = (sector: Sector): boolean => sector.kind !== 'points';

describe('WHEEL_SECTORS', () => {
  it('Should have 18 sectors', () => {
    expect(WHEEL_SECTORS).toHaveLength(18);
  });

  it('Should have every points value once', () => {
    const values = WHEEL_SECTORS.flatMap((sector) => (sector.kind === 'points' ? [sector.value] : []));

    expect([...values].sort((a, b) => a - b)).toEqual([100, 200, 250, 300, 350, 400, 450, 500, 600, 750, 1000]);
  });

  it('Should have every special sector once', () => {
    const kinds = WHEEL_SECTORS.filter(isSpecial).map(({ kind }) => kind);

    expect([...kinds].sort()).toEqual(['bankrupt', 'double', 'greeting', 'plus', 'prize', 'snowball', 'zero']);
  });

  it('Should not put special sectors next to each other around the wheel', () => {
    const hasNeighbours = WHEEL_SECTORS.some(
      (sector, index) => isSpecial(sector) && isSpecial(WHEEL_SECTORS[(index + 1) % WHEEL_SECTORS.length]),
    );

    expect(hasNeighbours).toBe(false);
  });
});
