import { describe, expect, it } from 'vitest';
import { getCellLetter } from './getCellLetter';

describe('getCellLetter', () => {
  it.each([
    ['НОВЫЙ ГОД', 1, 'Н'],
    ['НОВЫЙ ГОД', 6, 'Г'],
    ['ЖАР-ПТИЦА', 4, 'П'],
    ['ЁЛКА', 1, 'Ё'],
    ['ЁЛКА', 5, null],
    ['ЁЛКА', 0, null],
  ] satisfies [string, number, string | null][])('Should find letter of "%s" at cell %s', (answer, cellNumber, expected) => {
    expect(getCellLetter({ answer, cellNumber })).toBe(expected);
  });
});
