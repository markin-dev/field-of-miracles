import { describe, expect, it } from 'vitest';
import { normalizeLetter } from './normalizeLetter';

describe('normalizeLetter', () => {
  it.each([
    ['а', 'А'],
    ['Б', 'Б'],
    ['ё', 'Е'],
    ['Ё', 'Е'],
  ] satisfies [string, string][])('Should normalize "%s" as "%s"', (letter, expected) => {
    expect(normalizeLetter(letter)).toBe(expected);
  });
});
