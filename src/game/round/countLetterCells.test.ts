import { describe, expect, it } from 'vitest';
import { countLetterCells } from './countLetterCells';

describe('countLetterCells', () => {
  it.each([
    ['НОВЫЙ ГОД', 'О', 2],
    ['ЁЛКА', 'Е', 1],
    ['ЕЁЖ', 'Е', 2],
    ['ЁЛКА', 'Б', 0],
  ] satisfies [string, string, number][])('Should count cells of "%s" with letter %s', (answer, letter, expected) => {
    expect(countLetterCells({ answer, letter })).toBe(expected);
  });
});
