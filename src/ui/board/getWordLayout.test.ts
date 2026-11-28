import { describe, expect, it } from 'vitest';
import { getWordLayout } from './getWordLayout';

const AREA = { areaWidth: 1880, areaHeight: 430, maxCellSize: 150, minCellSize: 90 };

describe('getWordLayout', () => {
  it('Should use largest cells for short answer', () => {
    expect(getWordLayout({ ...AREA, wordLengths: [5, 3] })).toEqual({ cellSize: 150, lines: [[0, 1]] });
  });

  it('Should fit single word of 20 letters with cells not smaller than 90', () => {
    const { cellSize } = getWordLayout({ ...AREA, wordLengths: [20] });

    expect(cellSize).toBeGreaterThanOrEqual(90);
  });

  it('Should put four words of 5 letters into two lines', () => {
    expect(getWordLayout({ ...AREA, wordLengths: [5, 5, 5, 5] }).lines).toEqual([
      [0, 1],
      [2, 3],
    ]);
  });

  it('Should move whole word to next line', () => {
    expect(getWordLayout({ ...AREA, wordLengths: [10, 4, 1, 3] }).lines).toEqual([[0], [1, 2, 3]]);
  });

  it('Should shrink cells when lines do not fit in height', () => {
    const { cellSize } = getWordLayout({ ...AREA, areaHeight: 300, wordLengths: [7, 7, 7, 7] });

    expect(cellSize).toBeLessThan(150);
  });

  it('Should keep two lines after shrinking cells', () => {
    const { lines } = getWordLayout({ ...AREA, areaHeight: 300, wordLengths: [7, 7, 7, 7] });

    expect(lines).toHaveLength(2);
  });

  it('Should not go below minimum cell size', () => {
    expect(getWordLayout({ ...AREA, areaHeight: 100, wordLengths: [10, 10, 10] }).cellSize).toBe(90);
  });
});
