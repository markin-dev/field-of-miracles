import { describe, expect, it } from 'vitest';
import { scatter } from './scatter';

const isInUnitRange = (value: number): boolean => value >= 0 && value < 1;

describe('scatter', () => {
  it('Should return the requested number of points', () => {
    expect(scatter({ count: 7, seed: 1 })).toHaveLength(7);
  });

  it('Should return the same points for the same seed', () => {
    expect(scatter({ count: 5, seed: 42 })).toEqual(scatter({ count: 5, seed: 42 }));
  });

  it('Should return different points for different seeds', () => {
    expect(scatter({ count: 5, seed: 1 })).not.toEqual(scatter({ count: 5, seed: 2 }));
  });

  it('Should keep all values in the 0…1 range', () => {
    const values = scatter({ count: 200, seed: 0 }).flatMap(({ x, y, size, phase }) => [x, y, size, phase]);

    expect(values.every(isInUnitRange)).toBe(true);
  });
});
