import { describe, expect, it } from 'vitest';
import { pickIndex } from './pickIndex';

describe('pickIndex', () => {
  it.each([
    [0, 0],
    [0.33, 0],
    [0.34, 1],
    [0.99, 2],
    [1, 2],
  ] satisfies [number, number][])('Should pick index for roll %s of 3', (roll, expected) => {
    expect(pickIndex({ roll, length: 3 })).toBe(expected);
  });
});
