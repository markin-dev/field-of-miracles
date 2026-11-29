import { describe, expect, it } from 'vitest';
import { pickFontSize } from './pickFontSize';

const pickFor = (largestFitting: number): number =>
  pickFontSize({ maxSize: 54, minSize: 36, step: 2, isFitting: (size) => size <= largestFitting });

describe('pickFontSize', () => {
  it.each([
    [100, 54],
    [47, 46],
    [36, 36],
    [10, 36],
  ] satisfies [number, number][])('Should pick %s px text size as %s', (largestFitting, expected) => {
    expect(pickFor(largestFitting)).toBe(expected);
  });
});
